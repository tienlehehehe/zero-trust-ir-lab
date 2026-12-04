# Microservices (Mô phỏng dịch vụ nội bộ)

Thư mục chứa các microservice mô phỏng (`hr-service`, `finance-service`, `it-service`) phục vụ bài lab **Zero Trust Incident Response**.

## Giới thiệu

Các service này chỉ dùng để **mô phỏng** các phân hệ nghiệp vụ nội bộ trong môi trường lab nên thiết kế gọn, đơn giản — chủ yếu để kiểm chứng gọi/truy cập theo từng dịch vụ và ghi nhận log vào `./logs/lateral.json` (`LOG_DIR=./logs`) phục vụ theo dõi hành vi di chuyển ngang và phân tích trên Wazuh.

## Cách chạy dịch vụ

Cài đặt dependencies trước khi chạy (nếu chưa có `node_modules`):

```bash
npm install

```

Chạy tất cả service bằng lệnh:

```bash
npm start

```

Khi chạy `npm start`, hệ thống sẽ khởi chạy đồng thời 3 service trên **3 cổng riêng biệt** theo đúng thứ tự:

* **`hr-service`:** cổng **`3001`** (`hr-service/server.js`)
* **`finance-service`:** cổng **`3002`** (`finance-service/server.js`)
* **`it-service`:** cổng **`3003`** (`it-service/server.js`)

Log của các service được ghi vào thư mục `./logs` (trong đó có `lateral.json`).

```
