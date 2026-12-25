import re
from typing import List, Optional
from app.models.schemas import RawLogEntry, NormalizedLog


class LogNormalizer:
    """
    Normalizes disparate log schemas (Syslog, Firewall, EDR, DNS, Web)
    into a standardized NormalizedLog representation.
    """

    @staticmethod
    def normalize_entry(entry: RawLogEntry) -> NormalizedLog:
        raw = entry.raw_text
        source_ip: Optional[str] = None
        dest_ip: Optional[str] = None
        user: Optional[str] = None
        hostname: Optional[str] = None
        action = "INFO"
        event_type = "generic_event"
        port: Optional[int] = None
        process: Optional[str] = None

        # Extract IP Addresses
        ip_matches = re.findall(r"\b(?:\d{1,3}\.){3}\d{1,3}\b", raw)
        if ip_matches:
            source_ip = ip_matches[0]
            if len(ip_matches) > 1:
                dest_ip = ip_matches[1]

        # Extract User
        sudo_user_match = re.search(r"\bsudo:\s+([a-zA-Z0-9_\-]+)\s*:", raw)
        for_invalid_match = re.search(r"\bfor\s+invalid\s+user\s+([a-zA-Z0-9_\-]+)\b", raw, re.IGNORECASE)
        for_user_match = re.search(r"\b(?:Accepted|Failed)\s+(?:password|publickey)\s+for\s+(?:user\s+)?([a-zA-Z0-9_\-]+)\b", raw, re.IGNORECASE)
        user_match = re.search(r"\buser[=:]\s*([a-zA-Z0-9_\-]+)\b", raw, re.IGNORECASE)
        if sudo_user_match:
            user = sudo_user_match.group(1)
        elif for_invalid_match:
            user = for_invalid_match.group(1)
        elif for_user_match:
            user = for_user_match.group(1)
        elif user_match:
            user = user_match.group(1)

        # Extract Hostname
        on_host_match = re.search(r"\bon\s+host\s+([a-zA-Z0-9_.\-]+)\b", raw, re.IGNORECASE)
        host_match = re.search(r"\bhost[=:]\s*([a-zA-Z0-9_.\-]+)\b", raw, re.IGNORECASE)
        if on_host_match:
            hostname = on_host_match.group(1)
        elif host_match:
            hostname = host_match.group(1)
        else:
            known_host = re.search(r"\b((?:prod|app|cloud|db|web)-[a-zA-Z0-9_\-]+)\b", raw)
            if known_host:
                hostname = known_host.group(1)

        # Determine Event Type & Action
        raw_lower = raw.lower()
        if "failed password" in raw_lower:
            event_type = "ssh_authentication_failure"
            action = "FAILURE"
        elif "accepted password" in raw_lower or "accepted publickey" in raw_lower:
            event_type = "ssh_authentication_success"
            action = "SUCCESS"
        elif "sudo:" in raw_lower or "mimikatz" in raw_lower:
            event_type = "privilege_escalation"
            action = "EXECUTE"
            if "mimikatz" in raw_lower:
                process = "mimikatz"
        elif (
            "mysqldump" in raw_lower
            or ("file_creation" in raw_lower and "/tmp/" in raw_lower and any(ext in raw_lower for ext in (".dump", ".tar.gz", ".zip", ".sql")))
        ):
            event_type = "data_staging"
            action = "EXECUTE"
            process = "mysqldump" if "mysqldump" in raw_lower else None
        elif "dns_query" in raw_lower:
            event_type = "dns_query"
            action = "ALLOW"
            q_match = re.search(r"\bquery=([^\s]+)", raw, re.IGNORECASE)
            query_val = q_match.group(1).lower() if q_match else ""
            is_txt = "record_type=txt" in raw_lower
            if (
                "c2-exfil-node" in raw_lower
                or (is_txt and any(tok in query_val for tok in ("exfil", "attacker", "chunk-", "c2-")))
                or (is_txt and len(query_val) > 45)
            ):
                event_type = "dns_tunneling_exfiltration"

        return NormalizedLog(
            event_id=entry.event_id,
            timestamp=entry.timestamp,
            log_source=entry.log_source,
            event_type=event_type,
            user=user,
            source_ip=source_ip,
            dest_ip=dest_ip,
            hostname=hostname,
            action=action,
            port=port,
            process=process,
            raw_text=raw,
            metadata={"parsed_by": "traceback_normalizer_v1"}
        )

    @classmethod
    def normalize_batch(cls, entries: List[RawLogEntry]) -> List[NormalizedLog]:
        return [cls.normalize_entry(e) for e in entries]
