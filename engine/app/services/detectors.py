from typing import List, Tuple
from app.models.schemas import NormalizedLog, DetectedAlert, DecoySummary


class DeterministicDetectors:
    """
    Deterministic rule-based detectors for MITRE ATT&CK tactics & decoy classifier.
    """

    @staticmethod
    def analyze_logs(logs: List[NormalizedLog]) -> Tuple[List[DetectedAlert], List[DecoySummary]]:
        alerts: List[DetectedAlert] = []
        decoys: List[DecoySummary] = []

        failed_ssh_by_ip = {}
        failed_ssh_first_ts = {}
        for log in logs:
            # Rule 1: SSH Brute Force (T1110)
            if log.event_type == "ssh_authentication_failure":
                ip = log.source_ip or "unknown"
                failed_ssh_by_ip.setdefault(ip, []).append(log.event_id)
                failed_ssh_first_ts.setdefault(ip, log.timestamp)

            # Rule 2: Success After Failures (T1078)
            elif (
                log.event_type == "ssh_authentication_success"
                and log.source_ip
                and len(failed_ssh_by_ip.get(log.source_ip, [])) >= 3
            ):
                prior_ids = failed_ssh_by_ip[log.source_ip][-3:]
                alerts.append(
                    DetectedAlert(
                        alert_id=f"ALT-AUTH-SUCCESS-{log.event_id}",
                        rule_id="RULE-T1078-AUTH",
                        rule_name="Successful Authentication After Failure",
                        mitre_technique="T1078 (Valid Accounts)",
                        severity="HIGH",
                        timestamp=log.timestamp,
                        entities=[log.source_ip, log.user or "unknown", log.hostname or "unknown"],
                        evidence_event_ids=prior_ids + [log.event_id],
                        description=f"Successful SSH login by {log.user or 'unknown'} from {log.source_ip} on {log.hostname or 'unknown'} following {len(failed_ssh_by_ip[log.source_ip])} failed attempts"
                    )
                )

            # Rule 3: Privilege Escalation (T1548 / T1078)
            elif log.event_type == "privilege_escalation" or "mimikatz" in log.raw_text.lower():
                host_label = log.hostname or "unspecified-host"
                user_label = log.user or "unspecified-user"
                alerts.append(
                    DetectedAlert(
                        alert_id=f"ALT-PRIV-ESC-{log.event_id}",
                        rule_id="RULE-T1548",
                        rule_name="Privilege Escalation & Credential Access",
                        mitre_technique="T1548 (Abuse Elevation Control Mechanism)",
                        severity="HIGH",
                        timestamp=log.timestamp,
                        entities=[user_label, host_label],
                        evidence_event_ids=[log.event_id],
                        description=f"Privilege elevation or credential harvesting executed by user {user_label} on {host_label}"
                    )
                )

            # Rule 4: Lateral Movement (T1021.004)
            elif log.event_type == "ssh_authentication_success" and (
                "accepted publickey" in log.raw_text.lower()
                or (log.hostname and "db" in log.hostname.lower())
            ):
                src_label = log.source_ip or "internal-host"
                dst_label = log.hostname or "internal-target"
                alerts.append(
                    DetectedAlert(
                        alert_id=f"ALT-LAT-MOVE-{log.event_id}",
                        rule_id="RULE-T1021",
                        rule_name="SSH Lateral Pivot",
                        mitre_technique="T1021.004 (Remote Services: SSH)",
                        severity="CRITICAL",
                        timestamp=log.timestamp,
                        entities=[src_label, dst_label, log.user or "root"],
                        evidence_event_ids=[log.event_id],
                        description=f"Lateral SSH pivot detected from {src_label} to {dst_label}"
                    )
                )

            # Rule 5: Data Staging (T1074)
            elif log.event_type == "data_staging":
                host_label = log.hostname or "unspecified-host"
                alerts.append(
                    DetectedAlert(
                        alert_id=f"ALT-STAGING-{log.event_id}",
                        rule_id="RULE-T1074",
                        rule_name="Data Staging in Temporary Storage",
                        mitre_technique="T1074 (Data Staged)",
                        severity="HIGH",
                        timestamp=log.timestamp,
                        entities=[host_label, log.process or "file_staging"],
                        evidence_event_ids=[log.event_id],
                        description=f"Potential data staging activity detected on {host_label}"
                    )
                )

            # Rule 6: DNS Tunneling Exfiltration (T1071.004)
            elif log.event_type == "dns_tunneling_exfiltration":
                alerts.append(
                    DetectedAlert(
                        alert_id=f"ALT-EXFIL-{log.event_id}",
                        rule_id="RULE-T1071",
                        rule_name="DNS Tunneling Payload Exfiltration",
                        mitre_technique="T1071.004 (Application Layer Protocol: DNS)",
                        severity="CRITICAL",
                        timestamp=log.timestamp,
                        entities=[log.source_ip or "unknown-client", "dns-txt-exfil-domain"],
                        evidence_event_ids=[log.event_id],
                        description="Automated DNS TXT record tunneling query towards suspicious exfiltration domain"
                    )
                )

            # Sample cleared benign background events for UI display
            else:
                if len(decoys) < 5:
                    decoys.append(
                        DecoySummary(
                            event_id=log.event_id,
                            timestamp=log.timestamp,
                            log_source=log.log_source,
                            description=log.raw_text[:80] + ("..." if len(log.raw_text) > 80 else ""),
                            reason_cleared="No deterministic detection rule matched; baseline operational traffic"
                        )
                    )

        # Trigger SSH Brute Force Alert if >= 10 failures from one source IP
        for ip, ev_ids in failed_ssh_by_ip.items():
            if len(ev_ids) >= 10:
                alerts.append(
                    DetectedAlert(
                        alert_id=f"ALT-BRUTE-{ip}",
                        rule_id="RULE-T1110",
                        rule_name="SSH High-Velocity Brute Force",
                        mitre_technique="T1110 (Brute Force)",
                        severity="HIGH",
                        timestamp=failed_ssh_first_ts.get(ip, ""),
                        entities=[ip, "ssh-target"],
                        evidence_event_ids=ev_ids,
                        description=f"Detected {len(ev_ids)} rapid failed SSH authentication attempts from IP {ip}"
                    )
                )

        # Chronological ordering for narrative and attack replay
        alerts.sort(key=lambda a: a.timestamp or "")
        return alerts, decoys
