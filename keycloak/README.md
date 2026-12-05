# Keycloak Configuration & Realm

Tài liệu hướng dẫn tải và import file cấu hình realm **`Bodoi-corp-realm.json`** lên **Keycloak** cho bài lab Zero Trust IR.

## 1. Tải file Realm

1. Tải hoặc clone repository `zero-trust-ir-lab` về máy.
2. Vào thư mục `keycloak/` và lấy file **`Bodoi-corp-realm.json`**.

> Lưu ý: Kiểm tra lại các thông số URL/redirect/secret bên trong `Bodoi-corp-realm.json` trước khi import để đảm bảo khớp với địa chỉ Keycloak (`http://localhost:8080` hoặc IP/host của máy lab) và không để lộ thông tin nhạy cảm.

## 2. Import Realm trên Keycloak

1. Mở giao diện **Keycloak Admin Console** và đăng nhập bằng tài khoản quản trị.
2. Ở góc trên bên trái, bấm vào menu chọn **Realm** → chọn **Create realm**.
3. Tại mục **Resource** (hoặc **Import**), bấm **Browse** / **Choose file** và chọn file **`Bodoi-corp-realm.json`**.
4. Nhấn **Create** để tạo realm `Bodoi-corp`.

## 3. Kiểm tra sau khi import

* Kiểm tra client **`Bodoi-portal`** (tab **Clients**): xác nhận **Valid redirect URIs**, **Web origins** và lấy **Client secret** (tab **Credentials**) để điền vào `KEYCLOAK_CLIENT_SECRET` trong file `.env` của `Bodoi-portal`.
* Kiểm tra **Users**, **Groups** và **Realm roles** xem các tài khoản, nhóm và vai trò mẫu đã được tạo đúng chưa.

```
# Chạy Keycloak với output JSON
./kc.sh start-dev \
  --log="console,file" \
  --log-file=/duong/dan/file/log \
  --log-file-output=json
