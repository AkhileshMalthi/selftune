import json

ROLES = {"system", "user", "assistant"}


def build_training_texts(jsonl_path: str, end_of_text_token: str) -> list[str]:
    with open(jsonl_path, encoding="utf-8") as file:
        rows = [_parse_messages(line) for line in file]
    return [_format_chat(messages) + end_of_text_token for messages in rows if messages]


def _parse_messages(line: str) -> list[dict] | None:
    try:
        row = json.loads(line)
    except json.JSONDecodeError:
        return None
    messages = row.get("messages") if isinstance(row, dict) else None
    if not isinstance(messages, list) or not all(map(_is_message, messages)):
        return None
    return messages


def _is_message(message) -> bool:
    return (
        isinstance(message, dict)
        and message.get("role") in ROLES
        and isinstance(message.get("content"), str)
    )


def _format_chat(messages: list[dict]) -> str:
    return "".join(f"<|{message['role']}|>\n{message['content']}\n" for message in messages)
