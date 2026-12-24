# TECH: الخطة التقنية

الإصدار 1.1 · 24 كانون الأول 2026 · يجيب عن: **كيف نبنيه؟**

هذا الملف هو الاتفاق بين مبرمج Laravel ومبرمج React. أي تغيير في الـ API يُعدَّل هنا أولاً.

## 1. التقنيات

| الجزء | الاختيار | السبب |
| --- | --- | --- |
| Backend | Laravel (API) | منطق العمل والصلاحيات |
| Auth | Laravel Sanctum | مناسب لواجهة React منفصلة |
| Frontend | React + Vite + React Router | واجهة سريعة للأدوار المختلفة |
| Database | PostgreSQL | فهرس فريد جزئي يمنع قيدين نشطين |
| Map | Leaflet + OpenStreetMap | مفتوح المصدر، ولا يحتاج مفتاح API |
| Files | Laravel private disk | الوثائق لا تُنشر برابط عام |

تحديث اللوحات في النموذج: إعادة طلب البيانات كل 3 ثوانٍ (polling). لا حاجة إلى WebSockets الآن.

## 2. قاعدة البيانات

| الجدول | الحقول |
| --- | --- |
| `schools` | id, name, area, address, lat, lng |
| `users` | id, name, email, password, role (`guardian` / `school`), school_id (nullable) |
| `grade_seats` | id, school_id, grade, capacity |
| `students` | id, guardian_id, full_name, birth_date, gender |
| `enrollments` | id, student_id, school_id, grade, status (`active` / `closed`) |
| `applications` | id, type (`registration` / `transfer`), student_id, to_school_id, from_school_id (nullable), grade, status, reason (nullable), missing_documents (json, nullable), due_at (nullable), hold_expires_at (nullable) |
| `documents` | id, application_id, uploaded_by, type, path |
| `status_histories` | id, application_id, user_id (nullable), from_status, to_status, note, created_at |

`user_id` فارغ في السجل عندما ينفّذ النظام التغيير، مثل انتهاء المدة.

**مخطط العلاقات (ERD):**

```mermaid
erDiagram
  SCHOOLS ||--o{ USERS : employs
  SCHOOLS ||--o{ GRADE_SEATS : offers
  SCHOOLS ||--o{ ENROLLMENTS : has
  SCHOOLS ||--o{ APPLICATIONS : receives
  USERS ||--o{ STUDENTS : guardian_of
  STUDENTS ||--o{ ENROLLMENTS : enrolled_by
  STUDENTS ||--o{ APPLICATIONS : subject_of
  APPLICATIONS ||--o{ DOCUMENTS : contains
  APPLICATIONS ||--o{ STATUS_HISTORIES : logs
```

`available_seats` لا يُخزَّن في جدول، بل يُحسب حسب BR-01. وموقع السكن يُستخدم لحساب الاقتراح ولا يُحفظ.

**فهارس الحماية:**

```sql
CREATE UNIQUE INDEX one_active_enrollment
ON enrollments (student_id) WHERE status = 'active';

CREATE UNIQUE INDEX one_open_application
ON applications (student_id)
WHERE status IN ('submitted', 'no_objection', 'file_sent');

CREATE UNIQUE INDEX one_seat_row_per_grade
ON grade_seats (school_id, grade);
```

## 3. الـ API

كل المسارات تبدأ بـ `/api`، وكلها محمية ما عدا `login`.

| Method | Path | من | الوظيفة |
| --- | --- | --- | --- |
| POST | `/login` | الجميع | تسجيل الدخول |
| POST | `/logout` | الجميع | تسجيل الخروج |
| GET | `/me` | الجميع | المستخدم ودوره |
| GET | `/schools?grade=1&q=` | الجميع | المدارس مع `available_seats` |
| POST | `/schools/suggestions` | ولي الأمر | الحقول: grade, lat, lng, student_id (للنقل). يعيد المدارس مرتبة مع distance_km وavailable_seats، والاقتراح وسببه |
| GET | `/students` | ولي الأمر | أبناؤه |
| POST | `/students` | ولي الأمر | إضافة طفل |
| GET | `/applications` | الجميع | الطلبات المسموحة للمستخدم |
| GET | `/applications/{id}` | الجميع | التفاصيل والوثائق والسجل |
| POST | `/applications` | ولي الأمر | طلب جديد، مع الوثائق للمستجد |
| POST | `/applications/{id}/documents` | ولي الأمر | رفع النواقص |
| GET | `/documents/{id}` | حسب الصلاحية | فتح وثيقة |

**عمليات تغيير الحالة:** `POST /applications/{id}/{action}`

| action | من | الحقول | الحالة الجديدة |
| --- | --- | --- | --- |
| `accept` | المدرسة الجديدة | — | `accepted` |
| `accept-conditionally` | المدرسة الجديدة | missing_documents, due_at | `conditional` |
| `reject` | المدرسة الجديدة | reason | `rejected` |
| `no-objection` | المدرسة الجديدة | — | `no_objection` |
| `send-file` | المدرسة القديمة | documents | `file_sent` |
| `object` | المدرسة القديمة | reason | `objected` |
| `cancel` | ولي الأمر | — | `cancelled` |

`accept` يخدم الرحلتين: قبول المستجد، وتأكيد استلام ملف النقل.

| الرمز | المعنى |
| --- | --- |
| 403 | لا صلاحية |
| 409 | لا شاغر، أو انتقال حالة غير مسموح |
| 422 | بيانات ناقصة أو خاطئة |

## 4. أهم منطق في الـ Backend

كل تغيير حالة يمر بمكان واحد، مثل `ApplicationWorkflow`، ولا يُكتب داخل الـ Controller.

داخل `DB::transaction`:

1. قفل سطر `grade_seats` باستخدام `lockForUpdate()`.
2. قفل الطلب وقراءة حالته الحالية.
3. التأكد أن الانتقال مسموح.
4. فحص الشواغر عند أخذ مقعد جديد فقط.
5. تغيير الحالة والقيود.
6. إضافة سطر في `status_histories`.

عند `accept` لطلب نقل لا يُفحص الشاغر مجدداً، لأن المقعد محجوز أصلاً. أغلق القيد القديم أولاً، ثم افتح الجديد، وإلا رفضه الفهرس الفريد.

## 5. صفحات React

| المسار | الصفحة | الدور |
| --- | --- | --- |
| `/login` | الدخول | الجميع |
| `/guardian` | أبنائي وطلباتي | ولي الأمر |
| `/guardian/new` | النوع، ثم الموقع والصف، ثم الخريطة والاقتراح، ثم الوثائق | ولي الأمر |
| `/guardian/applications/:id` | متابعة الحالة | ولي الأمر |
| `/school` | الطلبات والشواغر | المدرسة |
| `/school/applications/:id` | التفاصيل والقرار | المدرسة |

للعرض في ثلاث نوافذ بحسابات مختلفة: استخدم ثلاثة ملفات تعريف للمتصفح، لأن النوافذ العادية تتشارك الجلسة نفسها.

## 6. بيانات العرض

| المدرسة | الصف | السعة | القيود النشطة | الشواغر |
| --- | --- | --- | --- | --- |
| الياسمين | 1 | 2 | 2 | 0 |
| النور | 1 | 3 | 1 | 2 |
| الياسمين | 4 | 3 | 2 (منهم ليان) | 1 |
| النور | 4 | 2 | 1 | 1 |

**مواقع المدارس الست** (أسماء وهمية، وإحداثيات تقريبية حول منطقة المزة). موقع السكن في العرض: 33.5000, 36.2500.

| المدرسة | lat | lng | المسافة | شواغر الصف 1 | شواغر الصف 4 |
| --- | --- | --- | --- | --- | --- |
| الياسمين | 33.5036 | 36.2500 | 0.4 كم | 0 | 1 |
| الأمل | 33.5000 | 36.2586 | 0.8 كم | 0 | 0 |
| **النور** | 33.4892 | 36.2500 | 1.2 كم | 2 | 1 |
| السنديان | 33.5000 | 36.2295 | 1.9 كم | 3 | 2 |
| الغوطة | 33.5234 | 36.2500 | 2.6 كم | 1 | 0 |
| بردى | 33.5000 | 36.2856 | 3.3 كم | 4 | 3 |

بهذه البيانات يقترح النظام النور لأحمد ولليان معاً.

الحسابات: والدة أحمد وليان (حساب واحد)، وموظف الياسمين، وموظف النور.

لإعادة العرض من الصفر: `php artisan migrate:fresh --seed`. هذا الأمر يمسح كل البيانات، فيُستخدم على نسخة العرض فقط.

## 7. ترتيب التنفيذ

| الخطوة | Backend | Frontend |
| --- | --- | --- |
| 1 | الجداول والبيانات الوهمية والدخول | الهيكل والدخول وبيانات مؤقتة مطابقة للـ API |
| 2 | المدارس والشواغر والاقتراح وإنشاء الطلب | القائمة والاقتراح أولاً، ثم الخريطة |
| 3 | قبول المستجد ورفضه | لوحة المدرسة، ثم **الرحلة الأولى كاملة** |
| 4 | «لا مانع» وإرسال الملف والاستلام | شاشات النقل، ثم **الرحلة الثانية كاملة** |
| 5 | اختبارات القبول في `SRS.md` | تجربة العرض مرتين |

إذا ضاق الوقت، احذف بهذا الترتيب: انتهاء المدة، ثم الإلغاء، ثم إكمال نواقص القبول الشرطي.
