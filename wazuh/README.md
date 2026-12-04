# Wazuh Rules, Log Collection & Agent Setup

Hướng dẫn đặt file **`local_rules.xml`**, cấu hình đường dẫn thu thập log (`<localfile>`) và kết nối **Wazuh Agent** tới **Wazuh All-in-One** cho bài lab Zero Trust IR.

## 1. Đặt file `local_rules.xml` trên Wazuh All-in-One / Manager

1. Sao chép file **`local_rules.xml`** trong thư mục `wazuh/` vào `/var/ossec/etc/rules/local_rules.xml` trên máy chạy **Wazuh All-in-One**:

```bash
sudo cp local_rules.xml /var/ossec/etc/rules/local_rules.xml

```

2. Phân quyền cho file rule:

```bash
sudo chown wazuh:wazuh /var/ossec/etc/rules/local_rules.xml
sudo chmod 660 /var/ossec/etc/rules/local_rules.xml

```

3. Kiểm tra cấu hình và khởi động lại `wazuh-manager`:

```bash
sudo /var/ossec/bin/wazuh-analysisd -t
sudo systemctl restart wazuh-manager

```

## 2. Khai báo đường dẫn `<localfile>` thu thập log

Mở file `/var/ossec/etc/ossec.conf` (trên máy chạy Wazuh Agent hoặc trực tiếp trên máy Wazuh All-in-One nếu thu thập tại chỗ) và thêm các khối `<localfile>` trỏ đúng tới đường dẫn file log thực tế của lab:

```xml
<ossec_config>
  <!-- Log kiểm toán & hành vi Bodoi-portal -->
  <localfile>
    <log_format>json</log_format>
    <location>/home/my-linux/Bodoi-portal/logs/audit.json</location>
  </localfile>

  <!-- Log truy cập HTTP Bodoi-portal -->
  <localfile>
    <log_format>syslog</log_format>
    <location>/home/my-linux/Bodoi-portal/logs/http.log</location>
  </localfile>

  <!-- Log tương tác/di chuyển ngang Microservices -->
  <localfile>
    <log_format>json</log_format>
    <location>/home/my-linux/microservices/logs/lateral.json</location>
  </localfile>

  <!-- Log Keycloak -->
  <localfile>
    <log_format>syslog</log_format>
    <location>/home/my-linux/keycloak/keycloak-26.7.2/data/log/keycloak.log</location>
  </localfile>
</ossec_config>

```

> Lưu ý: Kiểm tra lại `<log_format>` (`json` hoặc `syslog`) cho phù hợp với định dạng từng dòng log thực tế; nếu dùng máy khác với `my-linux`, hãy sửa lại đường dẫn tương ứng.

Khởi động lại dịch vụ sau khi cập nhật `ossec.conf`:

```bash
# Nếu cấu hình trên máy chạy Wazuh Agent:
sudo systemctl restart wazuh-agent

# Nếu cấu hình trực tiếp trên máy Wazuh All-in-One:
sudo systemctl restart wazuh-manager

```

## 3. Chạy Wazuh All-in-One trên máy khác và kết nối Wazuh Agent

Nếu **Wazuh All-in-One** đặt trên một máy chủ khác và các dịch vụ/log nằm trên máy lab (`my-linux`):

1. **Cài đặt `wazuh-agent**` trên máy lab (tương thích với phiên bản Wazuh Manager/All-in-One).
2. **Cấu hình địa chỉ Wazuh All-in-One** trong `/var/ossec/etc/ossec.conf` trên máy Agent:

```xml
<ossec_config>
  <client>
    <server>
      <address><IP_WAZUH_ALL_IN_ONE></address>
      <port>1514</port>
      <protocol>tcp</protocol>
    </server>
  </client>
</ossec_config>

```

3. **Đăng ký / kết nối Agent và khởi động dịch vụ** trên máy Agent:

```bash
sudo systemctl daemon-reload
sudo systemctl enable wazuh-agent
sudo systemctl start wazuh-agent
sudo systemctl status wazuh-agent

```

4. **Kiểm tra trạng thái kết nối:** Mở **Wazuh Dashboard** trên máy Wazuh All-in-One và kiểm tra Agent đã chuyển sang trạng thái **Active** (hoặc xem `/var/ossec/logs/ossec.log` trên máy Agent nếu có lỗi kết nối/đăng ký).

```
