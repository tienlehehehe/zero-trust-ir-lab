# Zero Trust Incident Response Lab (`zero-trust-ir-lab`)

Mã nguồn và cấu hình môi trường thực nghiệm **Triển khai Incident Response trong kiến trúc Zero Trust** (dựa trên định hướng **NIST SP 800-207**, **NIST SP 800-61 Rev.3**, **MITRE ATT&CK** và **ISO/IEC 27035**).

## Tổng quan kiến trúc

Mô hình lab được xây dựng theo hướng **Identity-Centric Security**, kết hợp quản lý danh tính tập trung, kiểm soát truy cập theo vai trò/ngữ cảnh và giám sát/tương quan log tập trung:

1. **Identity Provider (`keycloak/`):** Quản lý realm `Bodoi-corp` (từ file `Bodoi-corp-realm.json`), vai trò/nhóm, xác thực người dùng, cấp phát và thu hồi phiên/token.
2. **Ứng dụng doanh nghiệp & PEP (`Bodoi-portal/`):** Ứng dụng web Node.js/Express (cổng mặc định `3000`) chia các phân vùng (`Public`, `Profile`, `HR`, `Finance`, `IT`, `Admin`, `Documents`), kết nối Keycloak qua `config/keycloak.js`, kiểm tra quyền/ngữ cảnh và ghi log vào `logs/audit.json`, `logs/http.log` (cùng `exceptions.log`).
3. **Microservices (`microservices/`):** Các dịch vụ mô phỏng `hr-service` (port `3001`), `finance-service` (port `3002`) và `it-service` (port `3003`), ghi log tương tác dịch vụ vào `logs/lateral.json`.
4. **Giám sát & SIEM (`wazuh/`):** Thu thập telemetry qua Wazuh Agent, áp dụng rule từ `local_rules.xml` trên Wazuh All-in-One để sinh cảnh báo hỗ trợ điều tra và ứng phó sự cố của CSIRT.

## Các kịch bản & Playbook thực nghiệm

* **Playbook 1:** Account Compromise
* **Playbook 2:** Session Hijacking
* **Playbook 3:** Privilege Escalation Attempt
* **Playbook 4:** Unauthorized Resource Access
* **Playbook 5:** Data Exfiltration
* **Playbook 6:** Identity-Based Lateral Movement

## Cấu trúc thư mục

```text
zero-trust-ir-lab/
├── README.md
├── Bodoi-portal/
├── keycloak/
├── microservices/
└── wazuh/

```

Xem hướng dẫn chi tiết từng thành phần tại file `README.md` bên trong mỗi thư mục con.

## Lưu ý bảo mật & phạm vi lab

* Repo chỉ phục vụ mục đích học tập, nghiên cứu và thực nghiệm trên môi trường lab nội bộ.
* Không commit file `.env`, mật khẩu thật, client secret thật, token nhạy cảm hoặc dữ liệu sản xuất lên repository.

```
