# منصة التسجيل والنقل المدرسي

> **نسخة تجريبية (Prototype) بُنيت خلال Buildthon كلية الهندسة المعلوماتية، جامعة دمشق، كانون الأول 2026. البيانات والمدارس وهمية، والمشروع غير تابع لأي جهة رسمية، وغير جاهز للاستخدام الحقيقي.**

## العربية

### المشكلة

قد يتطلب تسجيل الطالب في مدرسة أو نقله منها مراجعات ورقية متكررة بين ولي الأمر والمدرستين. يهدف هذا النموذج إلى عرض الشواغر ومتابعة الطلبات والوثائق إلكترونياً.

### رحلتا الاستخدام

1. **تسجيل مستجد:** يختار ولي الأمر طالباً ومدرسة فيها شاغر، ويرسل الطلب مع الوثائق. تراجعه المدرسة المستقبِلة وتقبله أو تقبله شرطياً أو ترفضه.
2. **نقل طالب:** يرسل ولي الأمر طلب نقل لطالب مقيد إلى مدرسة أخرى. تصدر المدرسة المستقبِلة «لا مانع» وتحجز مقعداً لسبعة أيام. ترسل المدرسة الحالية ملف الطالب، ثم تؤكد المدرسة المستقبِلة استلامه. عند التأكيد يُغلق القيد القديم ويُفتح الجديد.

### التقنيات

- PHP 8.3+ وLaravel 13 لواجهة API والخادم.
- PostgreSQL لبيانات المدارس والطلاب والطلبات والقيود.
- Laravel Sanctum للمصادقة برموز Bearer.
- React وVite وReact Router للواجهة العربية RTL.
- Leaflet وOpenStreetMap للخريطة.
- قرص Laravel الخاص للوثائق المرفوعة.

### التشغيل محلياً

المتطلبات: PHP مع إضافات PostgreSQL، وComposer، وNode.js مع pnpm، وخادم PostgreSQL محلي.

من جذر المشروع:

```sh
pnpm install
cd artifacts/school-registration
composer install
cp .env.example .env
```

أنشئ قاعدة PostgreSQL محلية، ثم اضبط اتصال PostgreSQL في ملف `.env` (`DB_CONNECTION=pgsql`، و`DB_HOST`، و`DB_PORT`، و`DB_DATABASE`، و`DB_USERNAME`، و`DB_PASSWORD`). لا تضع بيانات اتصال حقيقية في مستودع Git.

بعد ضبط الاتصال:

```sh
php artisan key:generate
php artisan migrate --seed
pnpm run build
PORT=5000 sh serve.sh
```

يخدم `serve.sh` تطبيق Laravel على `0.0.0.0`، ويضبط أربعة عمال PHP وحدود رفع الملفات، ويستخدم المنفذ 5000 افتراضياً. اتركه يعمل أثناء استخدام التطبيق.

### الحدود المعروفة

هذا النموذج لا يدعم إنشاء حساب، أو إضافة طفل، أو استعادة كلمة المرور، أو اعتراض المدرسة الحالية، أو إلغاء الطلب، أو انتهاء مهلة الحجز تلقائياً.

بُني هذا النموذج بمساعدة Replit Agent.

## English

> **Prototype built during the December 2026 Buildthon at the Faculty of Informatics Engineering, Damascus University. The data and schools are fictional. This project is not affiliated with any official organization and is not ready for real-world use.**

### The problem

Registering a student at a school or transferring them can require repeated paper visits between a guardian and the schools. This prototype aims to show seat availability and track applications and documents online.

### The two journeys

1. **New registration:** A guardian chooses a student and a school with an available seat, then submits an application with documents. The receiving school reviews it and accepts, conditionally accepts, or rejects it.
2. **Student transfer:** A guardian submits a transfer request for an enrolled student to another school. The receiving school issues a no-objection and holds a seat for seven days. The current school sends the student's file, and the receiving school confirms receipt. Confirmation closes the old enrollment and opens the new one.

### Stack

- PHP 8.3+ and Laravel 13 for the API and server.
- PostgreSQL for schools, students, applications, and enrollments.
- Laravel Sanctum bearer-token authentication.
- React, Vite, and React Router for the Arabic RTL interface.
- Leaflet and OpenStreetMap for the map.
- Laravel's private disk for uploaded documents.

### Run locally

Requirements: PHP with PostgreSQL extensions, Composer, Node.js with pnpm, and a local PostgreSQL server.

From the project root:

```sh
pnpm install
cd artifacts/school-registration
composer install
cp .env.example .env
```

Create a local PostgreSQL database, then configure its connection in `.env` (`DB_CONNECTION=pgsql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD`). Do not put real connection credentials in the Git repository.

After configuring the connection:

```sh
php artisan key:generate
php artisan migrate --seed
pnpm run build
PORT=5000 sh serve.sh
```

`serve.sh` runs Laravel on `0.0.0.0`, configures four PHP workers and the upload limits, and defaults to port 5000. Keep it running while using the app.

### Known limits

This prototype does not support account registration, adding a child, password reset, objection by the current school, application cancellation, or automatic expiration of a seat hold.

Built with the help of Replit Agent.
