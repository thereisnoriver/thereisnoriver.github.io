---
layout: post
title: 'Known Weaknesses, Repeated Breaches: 17 Korean Security Incidents, Aug 2025 to Dec 2026'
date: 2026-12-13
description: 'A public-source review of 17 Korean financial and enterprise breaches: what failed, what was already known, and what could have been prevented.'
tags:
- security
- incident-analysis
- patch-management
- access-control
- banking
selected: 2
toc:
  sidebar: left
---

Between August 2025 and December 2026, Korean banks, card companies, telcos, and large platforms reported a long run of security incidents. I went through 17 of them, starting with the Lotte Card breach and ending with Hyundai Card and the Korea Securities Depository in December 2026.

The short version: **most of these were not new attack techniques. They were known weaknesses that had not been fixed.**

- 9 of the 17 were, in my assessment, highly preventable. Another 4 were moderately to highly preventable.
- In several cases the problem had already been flagged. Coupang and TVING had penetration-test findings on the same weakness. The FSS warned banks about attacks on internet-facing systems a month before the September 2026 bank intrusions.
- The systems that got hit most were not customer-facing banking apps. They were internet-reachable business systems: loan-agent lookup pages, employee mobile portals, sales-support tools.
- Detection was slow, and early damage estimates were badly off. Coupang did not notice for about seven months. Lotte Card's first report was roughly 1/100 of the final figure; KB Kookmin Bank's was about 1/18.
- Reports raised the possibility that the 2026 campaign used AI pentest tooling. That is not confirmed. Either way, the weaknesses exploited were ordinary ones.

Earlier posts covered parts of this in more detail: [Lotte Card](/posts/lotte_card_2025_security_analysis/), [the three telcos](/posts/korean_telecom_breaches_2025/), and [the October 2026 bank intrusions](/posts/korean_banking_intrusions_october_2026/). This post puts the whole period side by side.

## 1. Scope and method

I picked incidents that were large, had a published cause, or affected a whole sector. Where one campaign hit several institutions, I grouped them. For each incident I asked four questions:

| Question | What I looked for |
| --- | --- |
| Direct cause | Where the attacker got in and how |
| Known but not fixed | Patches, pen-test findings, regulator warnings, or tips that existed before the incident |
| Other failures | Slow detection, wrong scope estimates, late reporting, missing encryption, evidence loss |
| Preventability | High / Medium / Low, as defined below |

- **High:** acting on an existing finding, patch, or warning would likely have stopped it.
- **Medium:** standard controls (MFA, rate limiting, key rotation, network segmentation) would likely have stopped it or cut the damage a lot.
- **Low:** zero-day or novel technique; hard to stop from public information alone.

Sources are government investigation results, FSC/FSS announcements, National Assembly audit material, and news reports. Most incidents from October to December 2026 do not have a final official root cause yet. For those I only use what the company or regulator has said, and I mark them as preliminary. **The preventability ratings are my own assessment from public information, not an official finding.**

## 2. Incident log

Newest first. The date is the earliest confirmed date among attack, detection, and disclosure.

| Date | Organization | Scale | Main cause | Preventability |
| --- | --- | --- | --- | --- |
| 2026-12-08 | Korea Securities Depository | Some shareholder addresses | Stock-transfer agency website; path not disclosed | Not rated |
| 2026-12-06 | Hyundai Card | ~800K merchant owners | Mass queries on a no-login lookup page (over-exposure suspected) | High |
| 2026-12-03 | KDB (Korea Development Bank) | 216 customers | Login authentication bypass on a pension/banking page | High |
| 2026-11-29 | NHN Cloud → NHN PAYCO | ~6.06M members | GPU driver flaw → hypervisor compromise; CI stored in plaintext | Medium |
| 2026-11-28 | NH Investment & Securities, Samsung Securities, others | 7,961 / 13,895 | External integration systems (preliminary) | Medium–High |
| 2026-11-09 | Financial Security Institute (FSI) | ~130 files from 48 firms | Approval-logic flaw let attacker create a fake FSS-level account | Medium–High |
| 2026-10-17 | Daishin Securities, Mirae Asset AM, Bithumb | 38,490 (Daishin) | Server tied to non-face-to-face account opening, internal systems | Medium–High |
| Late Sep 2026 | Hana Bank, BNK Busan Bank, savings banks, capital firms | 16 firms, ~100K records (as of Oct 14) | Weak session checks on internet-facing business systems | High |
| 2026-09-28 | Shinhan Bank | 25,727 | Auth bypass on loan-agent lookup service | High |
| 2026-09-27 | KB Kookmin Bank | 2,210 (first reported 119) | Employee mobile work-support system; response stopped at IP blocking | High |
| 2026-05-29 | TVING | 39.54M accounts | Access keys stored in plaintext in source code | High |
| 2026-01-10 | Kyowon Group | ~600 VMs encrypted | Exposed server → lateral movement across affiliates (ransomware) | Medium |
| 2025-12-23 (disclosed) | Shinhan Card | ~190K merchant reps | 12 employees photographed screens and copied data by hand (2022-03 to 2025-05) | Medium |
| 2025-08-12 | Lotte Card | 2.97M people, ~200 GB | Unlisted WebLogic server missed an 8-year-old patch | High |
| 2025-08 | KT | Unauthorized micropayments | One shared femtocell certificate, valid 10 years; no device checks | High |
| 2025-07 (tip) | LG U+ | Server and account data (reported) | Contractor account; hardcoded password | Medium–High |
| 2025-04-14 | Coupang | 33.67M records | Ex-employee forged tokens with a hardcoded signing key | High |

## 3. Incident notes

### 3.1 2025: telcos, a card company, and an e-commerce platform

**Lotte Card (attack 2025-08-12, disclosed 09-18)**

- *Cause:* The attacker used the Oracle WebLogic RCE CVE-2017-10271 on an online payment server and installed a web shell. For 283,000 customers, card PINs and CVCs were included.
- *Known but not fixed:* The patch came out in 2017. The FSI warned the sector in January 2018 and again in August and October 2024. Lotte Card patched 48 WebLogic servers but missed one serving a small overseas service. That server was not in the security asset inventory, so it was never scanned.
- *Other failures:* The intrusion went unnoticed for 17 days. The first report said 1.7 GB; the final number was about 200 GB. Only 56% of the stolen data was encrypted. The company's CISO later said the attacker pulled data slowly to stay under detection thresholds and timed it before the daily log-encryption batch.
- *Preventability: High.* Asset inventory plus patching would have been enough. Not writing sensitive data to logs in plaintext would have limited the damage.

**KT (Aug–Sep 2025)**

- *Cause:* The attacker copied a KT femtocell certificate and server IP onto rogue femtocells and joined KT's internal network. Nearby phones attached to them, and the attacker captured IMSI/IMEI data and broke the encryption to grab ARS and SMS authentication codes.
- *Design flaws:* Every femtocell shipped to KT used the same certificate, valid for 10 years. Connections from abnormal IPs were not blocked, and device serial and location data were not checked.
- *Other failures:* KT first treated it as smishing. Past BPFDoor infections and late reporting surfaced during the investigation. The government referred possible evidence concealment to police.
- *Preventability: High.* Per-device certificates, short lifetimes with revocation, and an allowlist of registered equipment are standard.

**LG U+ (tip July 2025, reported to KISA 2025-10-23)**

- *Cause (as reported):* According to Phrack, attackers used credentials taken from a security contractor (SECUREKI) to reach LG U+ internal systems and pulled information on 8,938 servers and 42,256 accounts.
- *Known but not fixed:* Lawmakers pointed to passwords exposed in source code. When KISA passed on the tip in July, LG U+ replied that there was no intrusion and did not file a report.
- *Other failures:* Suspected servers were wiped or reinstalled, which blocked forensics. The ministry referred LG U+ to police for obstruction.
- *Preventability: Medium–High.* Contractor account control and removing hardcoded secrets are known controls, but a supply-chain entry limits what the prime company can control alone.

**Coupang (attack 2025-04-14 to 11-08, disclosed 11-29)**

- *Cause:* A former developer used a signing key from the authentication system he used to manage, forged access tokens, and walked through the gateway without logging in. Names and emails for 33.67M accounts were taken from the "edit my info" page.
- *Known but not fixed:* A pre-incident penetration test had flagged that tokens not issued through the normal flow could be abused. Only the specific finding was fixed. The signing key was hardcoded in source, and because rotating it was a hassle, the departed employee's key stayed valid.
- *Other failures:* The gateway accepted any token with a valid signature and did not check issuance records. Abnormal access went unnoticed for about seven months. The first report said about 4,500 accounts.
- *Preventability: High.* Secrets out of code, key rotation, credential revocation at offboarding, and checking tokens against issuance records are basic.

**Shinhan Card (2022-03 to 2025-05, disclosed 2025-12-23)**

- *Cause:* Twelve employees at regional sales offices photographed screens and wrote down new merchant owners' details by hand, then used them for card sales.
- *Control gaps:* Staff had more lookup access than the job needed, and lookup patterns were not monitored for over three years. The company found out only after a whistleblower went to the privacy regulator.
- *Preventability: Medium.* Screen photos are hard to block. Least privilege and per-user query-volume alerts would have caught it much earlier.

### 3.2 First half of 2026: ransomware and cloud keys

**Kyowon Group (2026-01-10)**

- *Cause:* An attacker entered through an internet-exposed server and moved across the network shared by group affiliates. About 600 virtual servers were encrypted. Investigators recovered web shells, and the company received extortion demands.
- *Control gaps:* No final root cause has been published. The exposed server and the flat network between affiliates are the visible gaps.
- *Other failures:* Some logs were deleted, which made scoping hard. It took about 13 hours from detection to the KISA report. Backups let the company restore service.
- *Preventability: Medium.* Exposed-asset review, web-shell detection, segmentation, and off-host logs are standard. The initial entry vulnerability is not public.

**TVING (attack 2026-05-29 to 31)**

- *Cause:* Using a development-environment access key stolen beforehand, the attacker took 361 development projects (30.35 GB) including source code. That code held production access keys and DB credentials in plaintext. The attacker then created a VM inside TVING's environment and pulled the user database.
- *Known but not fixed:* A 2024 penetration test had flagged the access-key problem. It was not fixed.
- *Other failures:* 44% of the leaked accounts (about 17.37M) were dormant or deleted accounts that should have been purged. Out of 265 staff, about 4 worked on security full time, excluding contractors.
- *Preventability: High.* Secrets managers, least-privilege IAM, short-lived credentials, and separate dev/prod environments are well established.

### 3.3 September to November 2026: the financial-sector campaign

This was one campaign, not a set of unrelated incidents. The entry points were internet-reachable business systems with weak authentication or session checks, not core banking. By the FSC's count, 37 financial firms had 40 incidents between September 30 and November 3, with about 473,000 records exposed. No final official root cause has been published.

**Shinhan Bank (first access 09-28, blocked 09-30)**

- *Cause:* The target was a lookup page where loan agents check the status of applications they submitted. The attacker obtained code values and reached the service without passing the agent verification step. Credential stuffing against agent accounts is also suspected.
- *Known but not fixed:* On September 4 the FSS warned about rising attacks on internet-exposed systems and told firms to remove unneeded services, ports, and APIs.
- *Other failures:* When one IP was blocked the attacker came back from another country (8 in total). Full blocking took 30 hours 11 minutes. The agent page could show income, loan limits, and some resident registration numbers.
- *Preventability: High.*

**KB Kookmin Bank (first access 09-27)**

- *Cause:* The attacker came in through an employee mobile work-support system. Kookmin was the first bank hit. Leaked data included account balances, loan history, and credit ratings.
- *Known but not fixed:* The first access was treated as routine abnormal traffic and only the IP was blocked. Two days later an attack from a Vietnamese IP took data on 81 more people. Confirming the leak took about 67 hours.
- *Other failures:* Lawmakers raised allegations that log deletion was ordered. Re-verification 24 days later raised the count from 119 to 2,210.
- *Preventability: High.* Keeping the employee system behind VPN or zero-trust access instead of on the open internet would likely have stopped it. Pulling the service at first detection would have prevented the second leak.

**Hana Bank, BNK Busan Bank, savings banks, capital firms, crypto exchanges (late Sep–Oct)**

- *Cause:* Busan Bank's external web server was attacked, and a page with weak session validation exposed data on 11 contractor developers. One news report called it an AI-agent attack but gave no source or evidence. Hana Bank's sales-support system was breached.
- *Common pattern:* Regulators said the same attacker IPs showed up at seven firms, and the attacker rotated IPs as they were blocked. That points to automation, not necessarily AI; scripts and ordinary scanners leave the same trail. The AI angle rests on one finding: a security analyst reported that a server believed to be behind credential stuffing against Shinhan Bank had an HTML title naming ARTEX, a Chinese-language LLM-based autonomous pentest tool on GitHub. Regulators have not confirmed it was used in the attacks.
- *Structural gap:* In an emergency review, 130 of 555 financial firms reported missing patches, no monitoring, or weak access control. A bank with an S rating on its security assessment was still breached.
- *Preventability: High.* Inventory of exposed assets and APIs, plus a permission check on every request.

**Daishin Securities, Mirae Asset Asset Management, Bithumb (late Oct)**

- *Cause:* At Daishin, a server tied to non-face-to-face account opening for discretionary investment; at Bithumb, internal business systems.
- *Problem:* Attacker IPs and a checklist had already gone out to the whole sector, and the same pattern worked again three weeks later. IP-based blocking does not stop an attacker who rotates IPs.
- *Preventability: Medium–High.*

**Financial Security Institute (2026-11-09)**

- *Cause:* An approval-process flaw let the attacker create a fake account with FSS-level permissions and download files. No FSS credentials were stolen; the permission logic itself was broken.
- *Known but not fixed:* Annual vulnerability assessments, penetration tests, and AI-tool checks did not catch it. The FSI assesses its own systems with its own team. An FSI official also said network separation rules may have limited AI-based source code review.
- *Preventability: Medium–High.* Server-side permission enforcement, manual approval and alerts for high-privilege account creation, and third-party testing.

### 3.4 Late November to December 2026: capital markets, cloud, card issuer

These five were disclosed within the last two weeks. No official findings yet; treat everything here as preliminary.

**NH Investment & Securities, Samsung Securities, others (11-28 to 30)**

- NH saw two rounds of abnormal access and is reviewing external integration systems. Counts grew after the first disclosure (NH 7,961, Samsung 13,895), and police opened a preliminary probe.
- *Preventability: Medium–High (preliminary).* The attack pattern and the checklist had been circulating since October.

**KDB (2026-12-03)**

- *Cause:* A login authentication bypass on a specific page of the internet-facing pension/banking system. Thirteen fields leaked, including resident registration and account numbers. IPs from 17 countries or regions were used.
- *Other failures:* Abnormal access continued for about four hours after the leak was detected, and a second attack came that night.
- *Preventability: High.* The sector had two months of warnings about authentication-bypass attacks.

**NHN Cloud → NHN PAYCO (attack 11-29, disclosed 12-08)**

- *Cause:* An NVIDIA GPU driver flaw gave the attacker a way into containers at the Gwangju data center, and some hypervisors got malware. Data from a tenant, PAYCO, leaked. This is a multi-tenant isolation failure.
- *Known but not fixed (unconfirmed):* NVIDIA published five high-severity GPU driver flaws on September 30. NHN Cloud has not said which CVE was used or whether it was patched.
- *Other failures:* PAYCO stored CI (connecting information) and birth dates in plaintext and found out a week after the attack began.
- *Preventability: Medium.* A known flaw could have been patched, but GPU drivers are slow to patch and need downtime. On the tenant side, field-level encryption would have cut the damage.

**Hyundai Card (2026-12-06)**

- *Cause:* Mass queries on a "rewards rate by merchant" page that needs no login. Merchant owners' names, phone numbers, home addresses, and encrypted account numbers may have leaked, none of which the page shows.
- *Likely cause (my reading, not official):* The backend API returned more fields than the page needed (excessive data exposure, as in the OWASP API Top 10), with no rate limit on a public endpoint.
- *Preventability: High.* Minimal response fields and rate limits on unauthenticated APIs are basic. The FSI had been warning about API security since September.

**Korea Securities Depository (2026-12-08)**

- Intrusion on the stock-transfer agency website; some individual shareholders' addresses may have leaked.
- *Not rated:* The path is not public. Still, a market infrastructure institution falling to the same kind of customer-facing lookup service suggests sector-wide warnings were not turning into fixes.

## 4. Patterns

Seven patterns came up again and again. Most incidents show more than one. Counts are out of the 17 in the log above.

| Pattern | Incidents | Count |
| --- | --- | --- |
| Not knowing what is exposed | Lotte Card (unlisted server), KT (unrecovered femtocells), Kyowon, Shinhan/KB/Hana/Busan, Daishin et al., KDB, Hyundai Card | 9 |
| Slow detection; response stops at IP blocking | Lotte Card 17 days, Coupang ~7 months, Shinhan Card 3 years, KB 67 hours, Shinhan Bank 30 hours, PAYCO 7 days, KDB | 7 |
| Authentication without authorization | Coupang (valid signature = pass), Shinhan Bank and KDB (auth bypass), Busan (session checks), FSI (approval logic), Hyundai Card (suspected) | 6 |
| Wrong scope estimates; evidence lost | Lotte Card 1.7→200 GB, Coupang 4,500→33.67M, KB 119→2,210, NH/Samsung revisions, Kyowon (logs deleted), LG U+ (servers reinstalled) | 6 |
| Too much data, too little encryption | Lotte Card (plaintext logs), TVING (deleted members kept), Shinhan Bank (agent page over-exposed), Shinhan Card (excess access), PAYCO (plaintext CI), Hyundai Card (over-exposure) | 6 |
| Findings and warnings not acted on | Lotte Card (patch and warnings), Coupang and TVING (pen tests), LG U+ (tip), banks (FSS warning on Sep 4) | 5 |
| Secrets and keys never rotated | Coupang (signing key), TVING (access keys), KT (shared 10-year cert), LG U+ (passwords) | 4 |

Some background that made these worse:

- **Assessments focus on core transaction systems.** A bank with a top security rating was still breached through a business-support system that the assessment did not really look at.
- **Basic controls are missing across the sector.** 130 of 555 financial firms self-reported gaps in patching, monitoring, or access control.
- **Defensive automation is late.** Network separation rules slowed the use of AI for defense. The FSC relaxed those rules twice in 2026 for security use.

## 5. Discussion

### 5.1 Why weren't known problems fixed?

The reasons that show up in research also show up here.

1. **You can't patch what you don't know you have.** Lotte Card didn't skip a patch on purpose. The server wasn't on the list.
2. **Patching can break production.** Large organizations are stuck between patching fast and risking outages, and patching slowly and risking a breach. A barely used legacy service is easy to push down the priority list, because if you touch it and it breaks, you own the outage.
3. **Nobody clearly owns the fix.** An interview study with 53 security practitioners found poor communication between whoever finds a vulnerability and whoever has to fix it, and unclear responsibility for the fix. With outsourcing and dispatched staff, the server owner, the operator, and the security team often work for different companies, which makes this worse.
4. **Findings get fixed one by one.** Coupang fixed the specific pen-test finding and did not revisit the token design. Rotating the key was inconvenient, so a former employee's key stayed live.
5. **Information doesn't turn into action by itself.** Publishing vulnerability data has a weak link to actual patching. Hard deadlines help: in one large enterprise, 56.8% of patches were done within two weeks and 62.2% within three weeks under CISA KEV deadlines.

### 5.2 Did the attackers know, or did they get lucky?

Usually both. **They scan widely, and dig deep wherever something opens.** Initial access tends to be opportunistic; what happens after is targeted.

| Type | Incidents | Evidence |
| --- | --- | --- |
| Opportunistic entry, targeted theft | Lotte Card | The FSI warned about vulnerability scanning against the financial sector in 2024. After entry, the theft was slow and timed around the encryption batch. |
| Sector-wide campaign | 2026 financial-sector incidents | Same IPs at several firms, IP rotation, likely automation. Woori and NH NongHyup saw attempts only. But choosing internet-facing business systems was deliberate. |
| Targeted from the start | KT | Modified femtocells, copied certificates, a vehicle driving around: a planned operation. |
| Insider | Coupang, Shinhan Card | Abuse of knowledge and access from the job. Coupang's attacker even ran test attacks first. |
| Prepared intrusion | TVING, FSI, NHN Cloud | A key stolen in advance, an understanding of permission logic, a GPU driver to hypervisor chain. |

The takeaway: leave a known weakness open and the attacker doesn't need to find it. Automated scanning will. LLM agents given a CVE description were able to exploit 87% of a set of real one-day vulnerabilities. The patch itself can be the hint: for 97.1% of CVEs with a linked GitHub fix, the fix was committed before the CVE was published, with a median gap of 18 days.

## 6. What this means for research

These 17 incidents don't mainly ask "how do we stop new attacks?" They ask **why organizations don't fix known weaknesses, and how they could fix them faster and more safely.** I grouped that into four topics and one direction.

### 6.1 Topics and representative papers

| Topic | Related incidents | Papers |
| --- | --- | --- |
| Organizational and human factors in vulnerability management | Lotte Card, Coupang, TVING, 130 financial firms | [The Unpatchables](https://www.usenix.org/conference/usenixsecurity24/presentation/ethembabaoglu) (USENIX Security 2024), [Speedrunning the Maze](https://project-theseus.pages.dev/publication/2025/speedrunning-the-maze) (2025), [SoK: Towards Effective Automated Vulnerability Repair](https://www.usenix.org/system/files/usenixsecurity25-li-ying.pdf) (USENIX Security 2025) |
| Secrets and credential management | Coupang, TVING, LG U+, KT | [Secret leaks in cloud buckets](https://project-theseus.nl/publication/2025/the-file-that-contained/the-file-that-contained.pdf) (IEEE S&P 2025), [AssetHarvester](https://arxiv.org/pdf/2403.19072) (ICSE 2025), [New users' experiences with secret management tools](https://arxiv.org/pdf/2509.09036) (arXiv 2025) |
| Access control and authorization flaws | Banks, FSI, Hyundai Card, KDB | [Detecting BOLA in database-backed applications](https://dl.acm.org/doi/pdf/10.1145/3658644.3690227) (CCS 2024), [BOLA in the wild](https://arxiv.org/pdf/2605.25865) (arXiv 2026), [Runtime BOLA detection in black-box web apps](https://arxiv.org/pdf/2611.00738) (arXiv 2026) |
| Offensive and defensive AI agents | 2026 financial-sector campaign | [PentestGPT](https://www.usenix.org/conference/usenixsecurity24/presentation/deng) (USENIX Security 2024), [Cybench](https://arxiv.org/abs/2408.08926) (ICLR 2025), [CVE-Bench](https://proceedings.mlr.press/v267/zhu25i.html) (ICML 2025), [Teams of LLM agents](https://aclanthology.org/2026.eacl-long.2) (EACL 2026) |

arXiv entries are preprints and have not been peer reviewed.

### 6.2 A direction: from a public patch to a fix that fits your environment

Put together, the question becomes: **when a vulnerability and its patch are published, can we tell whether it actually affects our environment, and apply a fix that fits our version and configuration, verified and without taking the service down?**

| Step | Goal | Recent work |
| --- | --- | --- |
| 1. Impact | Is the vulnerable code reachable in our version, config, and network? | [CAPE](https://arxiv.org/pdf/2610.13071) (arXiv 2026), [Severity Is Not Exploitability](https://journals.pan.pl/Content/138493/25_5408_Siewruk_L_sk.pdf) (2026) |
| 2. Reproduce | Build a PoC from the public patch and run it against a copy of our environment | [Patch-to-PoC](https://arxiv.org/abs/2602.07287) (arXiv 2026), [PoCEvolve](https://arxiv.org/pdf/2607.22076) (arXiv 2026) |
| 3. Port the fix | Backport the upstream patch to our version, or apply a mitigation | [PortGPT](https://arxiv.org/pdf/2510.22396) (arXiv 2025), [BackportBench](https://dl.acm.org/doi/pdf/10.1145/3797127) (FSE 2026) |
| 4. Verify | Is the attack blocked, and does everything else still work? | [Patch Validation in Automated Vulnerability Repair](https://arxiv.org/abs/2603.06858) (arXiv 2026), [VulnRepairEval](https://arxiv.org/html/2509.03331) (arXiv 2025) |
| 5. Deploy without downtime | Hot patch or virtual patch | [StackPatch](https://dl.acm.org/doi/10.1145/3719027.3765200) (2025) |

Step 4 is where the open problem is. Over 40% of automated patches that passed basic tests failed the PoC+ tests that developers wrote for the official fix. Before an automated fix goes near production, we need a way to show it can be trusted.

## Sources

**Government and regulator material**

- [Ministry of Science and ICT: KT interim investigation results (2025-11-06)](https://www.korea.kr/briefing/policyBriefingView.do?newsId=156726252)
- [FSC: Strengthening financial-sector security management (2026-10-14, KDI summary)](https://eiec.kdi.re.kr/policy/materialView.do?num=288099&topic=P)
- [Coupang joint investigation results (2026-02-10, Newsis)](https://www.newsis.com/view/NISX20260210_0003509704)
- [TVING joint investigation results (2026-09-03, Digital Daily)](https://m.ddaily.co.kr/page/view/2026090314000838533)
- [KT and LG U+ investigation results (2025-12-29, NewDaily)](https://biz.newdaily.co.kr/site/data/html/2025/12/29/2025122900151.amp.html)
- [MSIT–FSC joint briefing on Lotte Card (2025-09-19, Newsis)](https://mobile.newsis.com/view/NISX20250919_0003335846)
- [FSI assessment-system incident (2026-11, Byline Network)](https://byline.network/2026/11/12-667/)

**Incident reporting**

- [Lotte Card: WebLogic missing from the asset inventory (Digital Daily)](https://www.ddaily.co.kr/page/view/2025101014431200842)
- [Lotte Card CISO on lessons learned (Boan News)](https://m.boannews.com/html/detail.html?idx=142751)
- [Coupang: hardcoded signing key (Boan News)](https://m.boannews.com/html/detail.html?idx=142059)
- [Shinhan Card: 12 employees involved (Boan News)](https://m.boannews.com/html/detail.html?idx=141162)
- [Bank intrusions timeline and IP rotation (via Daum)](https://v.daum.net/v/4iLFNRZvHq)
- [Same attacker IPs across seven firms (SBS Biz)](https://biz.sbs.co.kr/amp/article/20000338258)
- [ARTEX console found on suspected attack server (Dailian)](https://www.dailian.co.kr/news/view/1697599)
- [KB Kookmin Bank: 67 hours to confirm (Byline Network)](https://byline.network/2026/10/1022-5)
- [KDB: authentication bypass, 17 countries' IPs (Yonhap via Korean Center)](https://www.koreancenter.or.kr/news/articleView.html?idxno=1452049)
- [NHN Cloud: NVIDIA driver flaws (BleepingComputer)](https://bleepingcomputer.com/news/security/hackers-exploit-nvidia-driver-flaws-in-nhn-cloud-hypervisor-breach)
- [Hyundai Card: no-login lookup page (ZDNet Korea)](https://zdnet.co.kr/view?no=20261209105426)
- [Financial-sector totals through Nov 3 (Digital Today)](https://www.digitaltoday.co.kr/jp/view/136602/korea-securities-depository-also-hit-by-hacking-attack)

**Research on patching and organizations**

- [Alomar et al., interviews with 53 practitioners on vulnerability discovery and management (SOUPS 2020)](https://www.usenix.org/system/files/soups2020-alomar.pdf)
- [Fang et al., LLM Agents can Autonomously Exploit One-day Vulnerabilities (2024)](https://arxiv.org/abs/2404.08144)

*Based on public information as of December 13, 2026. Most incidents from October 2026 onward are still under investigation, and figures and causes may change. Preventability ratings are my own assessment.*
