@echo off
REM Starts MySQL instance for ICMR Oral Cancer project
if exist "C:\xampp\mysql\bin\mysqld.exe" (
    "C:\xampp\mysql\bin\mysqld.exe" --defaults-file="C:\xampp\mysql\bin\my.ini" --standalone
) else (
    echo MySQL executable not found in C:\xampp\mysql\bin\mysqld.exe
    pause
)
