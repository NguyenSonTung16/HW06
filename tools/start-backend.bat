@echo off
rem Khoi dong backend EShop (:3000) cho kiem thu API HW06. Moi lan khoi dong, backend tu xoa va tao lai DB (database.js).
rem Dong cua so de tat backend.
set SUT=D:\vscode\Software testing\eshop-sut
start "EShop backend :3000 (HW06)" cmd /k "cd /d "%SUT%\backend" && node server.js"
