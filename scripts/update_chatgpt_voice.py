"""Refresh only the ChatGPT Voice block, then run loon2egern.py to publish both formats."""

import ipaddress
import json
from pathlib import Path

if __package__:
    from .rule_files import write_if_changed
    from .sync import fetch_text
else:
    from rule_files import write_if_changed
    from sync import fetch_text


URL = "https://openai.com/chatgpt-voice.json"
BEGIN = "# BEGIN ChatGPT Voice\n"
END = "# END ChatGPT Voice\n"


def update(path: Path, data: dict) -> None:
    text = path.read_text(encoding="utf-8")
    if text.count(BEGIN) != 1 or text.count(END) != 1:
        raise ValueError("Missing or duplicate ChatGPT Voice markers")
    before, rest = text.split(BEGIN)
    old, after = rest.split(END)
    hosts = set()
    for entry in data["prefixes"]:
        (key, value), = entry.items()
        network = ipaddress.ip_network(value)
        if (key != f"ipv{network.version}Prefix" or network.num_addresses != 1
                or not network.is_global or network.is_multicast):
            raise ValueError(f"Expected a single public voice address: {entry}")
        hosts.add(network)
    if not hosts or len(hosts) < old.count("IP-CIDR") / 2:
        raise ValueError("Missing or incomplete ChatGPT Voice list")
    lines = []
    for host in sorted(hosts, key=lambda net: (net.version, net.network_address)):
        kind = "IP-CIDR" if host.version == 4 else "IP-CIDR6"
        lines.append(f"{kind},{host},no-resolve\n")
    changed = write_if_changed(path, before + BEGIN + "".join(lines) + END + after)
    print(f"ChatGPT Voice: {len(hosts)} hosts, changed={changed}")


if __name__ == "__main__":
    target = Path(__file__).resolve().parents[1] / "Custom/ChatGPT.list"
    update(target, json.loads(fetch_text(URL)))
