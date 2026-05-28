import json
import time
from datetime import datetime
from pathlib import Path
from typing import Any

from openai import OpenAI

# 按你的要求：测试阶段显式写入
API_KEY = "sk-18ad3a2eca7248bdadf10d973943d512"
BASE_URL = "https://api.deepseek.com"
MODEL = "deepseek-chat"

OUTPUT_DIR = Path(__file__).parent / "deepseek_test_outputs"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def to_jsonable(obj: Any) -> Any:
    if obj is None:
        return None
    if isinstance(obj, (str, int, float, bool)):
        return obj
    if isinstance(obj, list):
        return [to_jsonable(i) for i in obj]
    if isinstance(obj, dict):
        return {k: to_jsonable(v) for k, v in obj.items()}
    if hasattr(obj, "model_dump"):
        try:
            return obj.model_dump()
        except Exception:
            pass
    if hasattr(obj, "__dict__"):
        return {k: to_jsonable(v) for k, v in obj.__dict__.items() if not k.startswith("_")}
    return str(obj)


def run_non_stream(client: OpenAI, thinking_enabled: bool, effort: str | None) -> dict[str, Any]:
    messages = [{"role": "user", "content": "9.11 and 9.8, which is greater?"}]

    started = time.time()
    req: dict[str, Any] = {
        "model": MODEL,
        "messages": messages,
        "stream": False,
        "extra_body": {"thinking": {"type": "enabled" if thinking_enabled else "disabled"}},
    }
    if thinking_enabled and effort:
        req["reasoning_effort"] = effort

    response = client.chat.completions.create(**req)
    elapsed_ms = round((time.time() - started) * 1000, 2)

    response_dump = to_jsonable(response)
    choice0 = response_dump.get("choices", [{}])[0]
    msg = choice0.get("message", {})

    return {
        "mode": "non_stream",
        "thinking_enabled": thinking_enabled,
        "reasoning_effort": effort,
        "elapsed_ms": elapsed_ms,
        "assistant_content": msg.get("content"),
        "assistant_reasoning_content": msg.get("reasoning_content"),
        "finish_reason": choice0.get("finish_reason"),
        "usage": response_dump.get("usage"),
        "raw_response": response_dump,
    }


def run_stream(client: OpenAI, thinking_enabled: bool, effort: str | None) -> dict[str, Any]:
    messages = [{"role": "user", "content": "How many Rs are there in the word 'strawberry'?"}]

    started = time.time()
    req: dict[str, Any] = {
        "model": MODEL,
        "messages": messages,
        "stream": True,
        "extra_body": {"thinking": {"type": "enabled" if thinking_enabled else "disabled"}},
    }
    if thinking_enabled and effort:
        req["reasoning_effort"] = effort

    stream = client.chat.completions.create(**req)

    chunks: list[dict[str, Any]] = []
    reasoning_content = ""
    content = ""
    finish_reason = None

    for chunk in stream:
        chunk_dump = to_jsonable(chunk)
        chunks.append(chunk_dump)

        choices = chunk_dump.get("choices", [])
        if not choices:
            continue

        delta = choices[0].get("delta", {})
        rc = delta.get("reasoning_content")
        cc = delta.get("content")

        if rc:
            reasoning_content += rc
        if cc:
            content += cc

        if choices[0].get("finish_reason") is not None:
            finish_reason = choices[0].get("finish_reason")

    elapsed_ms = round((time.time() - started) * 1000, 2)

    return {
        "mode": "stream",
        "thinking_enabled": thinking_enabled,
        "reasoning_effort": effort,
        "elapsed_ms": elapsed_ms,
        "assistant_content": content,
        "assistant_reasoning_content": reasoning_content,
        "finish_reason": finish_reason,
        "chunk_count": len(chunks),
        "raw_chunks": chunks,
    }


def build_integration_field_doc(results: dict[str, Any], output_json_name: str) -> str:
    lines = [
        "# DeepSeek 输入输出字段测试报告（Phase 2 前置）",
        "",
        f"- 时间：{results['meta']['timestamp']}",
        f"- 模型：{results['meta']['model']}",
        f"- Base URL：{results['meta']['base_url']}",
        f"- 原始结果文件：`{output_json_name}`",
        "",
        "## 请求规范（本次实测）",
        "- 使用 `model=deepseek-chat`",
        "- 思考模式开关通过 `extra_body={\"thinking\": {\"type\": \"enabled/disabled\"}}`",
        "- 思考强度通过 `reasoning_effort=high/max`",
        "- 流式输出 `stream=True`；非流式 `stream=False`",
        "",
        "## 响应字段对接建议",
        "### 非流式",
        "- 主回答：`choices[0].message.content`",
        "- 思考内容：`choices[0].message.reasoning_content`（可能为空）",
        "- 结束原因：`choices[0].finish_reason`",
        "- Token：`usage`",
        "",
        "### 流式",
        "- 主回答增量：`choices[0].delta.content`",
        "- 思考增量：`choices[0].delta.reasoning_content`（可能为空）",
        "- 完成标识：`choices[0].finish_reason`",
        "",
        "## 分测试用例统计",
    ]

    for idx, c in enumerate(results["cases"], start=1):
        case = c["case"]
        ns = c["non_stream"]
        st = c["stream"]
        lines += [
            f"### Case {idx} - thinking={case['thinking_enabled']}, effort={case['effort']}",
            f"- Non-stream latency(ms): {ns['elapsed_ms']}",
            f"- Non-stream reasoning length: {len(ns['assistant_reasoning_content'] or '')}",
            f"- Non-stream content length: {len(ns['assistant_content'] or '')}",
            f"- Stream latency(ms): {st['elapsed_ms']}",
            f"- Stream chunk count: {st['chunk_count']}",
            f"- Stream reasoning length: {len(st['assistant_reasoning_content'] or '')}",
            f"- Stream content length: {len(st['assistant_content'] or '')}",
            "",
        ]

    lines += [
        "## 前端接口映射建议（给 Phase 3 用）",
        "- `assistantMessage` <= content 聚合结果",
        "- `reasoning` <= reasoning_content 聚合结果（无则返回空字符串或 null）",
        "- `mode` <= 前端请求 mode 原样回传",
    ]
    return "\n".join(lines)


def main() -> None:
    client = OpenAI(api_key=API_KEY, base_url=BASE_URL)

    matrix = [
        {"thinking_enabled": True, "effort": "high"},
        {"thinking_enabled": False, "effort": None},
        {"thinking_enabled": True, "effort": "max"},
    ]

    results = {
        "meta": {
            "timestamp": datetime.now().isoformat(),
            "base_url": BASE_URL,
            "model": MODEL,
        },
        "cases": [],
    }

    for case in matrix:
        non_stream = run_non_stream(client, case["thinking_enabled"], case["effort"])
        stream = run_stream(client, case["thinking_enabled"], case["effort"])
        results["cases"].append({
            "case": case,
            "non_stream": non_stream,
            "stream": stream,
        })

    ts = int(time.time())
    json_file = OUTPUT_DIR / f"deepseek_chat_test_{ts}.json"
    json_file.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")

    md_file = OUTPUT_DIR / "latest_field_report.md"
    md_file.write_text(build_integration_field_doc(results, json_file.name), encoding="utf-8")

    print(f"Detailed JSON: {json_file}")
    print(f"Field report: {md_file}")


if __name__ == "__main__":
    main()
