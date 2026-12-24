# API

Base path: `/api` (same origin as the React app). Every route needs `Authorization: Bearer <token>`, except `POST /login` and `GET /health`.
Send `Accept: application/json`. Keep the token in `sessionStorage`.

The responses below are real, captured from one run on demo data. IDs will differ. Tokens are masked.

## Errors

Shape: `{"message": "..."}`, plus `errors` (field => messages) on 422. All messages are in Arabic.

| Code | Meaning |
| --- | --- |
| 401 | not logged in or token revoked |
| 403 | no permission |
| 404 | not found |
| 409 | no free seat, open application already exists, or transition not allowed |
| 413 | request larger than 25 MB |
| 422 | missing or invalid data (including wrong password) |

## Values

- `role`: `guardian`, `school`
- `type`: `registration`, `transfer`
- `status`: `submitted`, `accepted`, `conditional`, `rejected`, `cancelled`, `no_objection`, `file_sent`, `objected`, `expired`
- Dates are ISO 8601 (UTC).

## Uploads

Use `multipart/form-data` (do not set `Content-Type` yourself). Fields `documents[]` (JPG, PNG, PDF; 5 MB each; max 5 files) and optional `document_types[]` (label per file, same order).
Document `url` values need the bearer header, so a plain link will not work: fetch the file, then open a blob URL.

## GET /health

Public. Returns `{"ok": true, "database": "pgsql"}`, or `503` with `"ok": false`.

Request:

```
GET /api/health
```

## POST /login

Demo accounts (password `password`): `parent@demo.test`, `yasmin@demo.test`, `nour@demo.test`.

Request:

```
POST /api/login
Content-Type: application/json

{"email":"parent@demo.test","password":"password"}
```

Response `200`:

```json
{
    "token": "<token>",
    "user": {
        "id": 1,
        "name": "أم أحمد",
        "email": "parent@demo.test",
        "role": "guardian",
        "school_id": null
    }
}
```

## POST /login: wrong password

Response `422`:

```json
{
    "message": "البيانات المدخلة غير صحيحة",
    "errors": {
        "email": [
            "البريد الإلكتروني أو كلمة المرور غير صحيحة"
        ]
    }
}
```

## POST /logout

Returns `204` with no body and revokes this token only.

Request:

```
POST /api/logout
```

## GET /me (guardian)

Request:

```
GET /api/me
```

Response `200`:

```json
{
    "id": 1,
    "name": "أم أحمد",
    "email": "parent@demo.test",
    "role": "guardian",
    "school_id": null
}
```

## GET /me (school)

`seats` lists each grade: `capacity`, `enrolled`, `reserved` (transfers in `no_objection` or `file_sent`), `free`.

Request:

```
GET /api/me
```

Response `200`:

```json
{
    "id": 3,
    "name": "موظف النور",
    "email": "nour@demo.test",
    "role": "school",
    "school_id": 3,
    "school": {
        "id": 3,
        "name": "النور",
        "area": "المزة"
    },
    "seats": [
        {
            "grade": 1,
            "capacity": 3,
            "enrolled": 1,
            "reserved": 0,
            "free": 2
        },
        {
            "grade": 4,
            "capacity": 2,
            "enrolled": 1,
            "reserved": 0,
            "free": 1
        }
    ]
}
```

## Without a token

Request:

```
GET /api/me
```

Response `401`:

```json
{
    "message": "يرجى تسجيل الدخول"
}
```

## GET /schools

`grade` (1-12) is required, `q` searches the name. Full schools are included with `available_seats: 0`.

Request:

```
GET /api/schools?grade=1&q=نور
```

Response `200`:

```json
[
    {
        "id": 3,
        "name": "النور",
        "area": "المزة",
        "address": "عنوان تجريبي 3، المزة، دمشق",
        "lat": 33.4892,
        "lng": 36.25,
        "available_seats": 2
    }
]
```

## POST /schools/suggestions

Guardian only. Send `student_id` for a transfer to exclude the current school. Only schools with a free seat are returned, nearest first; at the same displayed distance (0.1 km), more seats first. With none, `suggestion` is `null` and `message` is set.

Request:

```
POST /api/schools/suggestions
Content-Type: application/json

{"grade":1,"lat":33.5,"lng":36.25}
```

Response `200`:

```json
{
    "schools": [
        {
            "id": 3,
            "name": "النور",
            "area": "المزة",
            "address": "عنوان تجريبي 3، المزة، دمشق",
            "lat": 33.4892,
            "lng": 36.25,
            "available_seats": 2,
            "distance_km": 1.2
        },
        {
            "id": 4,
            "name": "السنديان",
            "area": "المزة",
            "address": "عنوان تجريبي 4، المزة، دمشق",
            "lat": 33.5,
            "lng": 36.2295,
            "available_seats": 3,
            "distance_km": 1.9
        },
        {
            "id": 5,
            "name": "الغوطة",
            "area": "المزة",
            "address": "عنوان تجريبي 5، المزة، دمشق",
            "lat": 33.5234,
            "lng": 36.25,
            "available_seats": 1,
            "distance_km": 2.6
        },
        {
            "id": 6,
            "name": "بردى",
            "area": "المزة",
            "address": "عنوان تجريبي 6، المزة، دمشق",
            "lat": 33.5,
            "lng": 36.2856,
            "available_seats": 4,
            "distance_km": 3.3
        }
    ],
    "suggestion": {
        "school_id": 3,
        "reason": "الأقرب إليك وفيها شاغر: 1.2 كم تقريباً، مقعدان للصف الأول"
    },
    "message": null
}
```

## GET /students

Guardian only. `enrollment` is `null` when the child has no active enrollment.

Request:

```
GET /api/students
```

Response `200`:

```json
[
    {
        "id": 1,
        "full_name": "أحمد",
        "birth_date": "2020-12-24",
        "gender": "ذكر",
        "enrollment": null
    },
    {
        "id": 2,
        "full_name": "ليان",
        "birth_date": "2017-12-24",
        "gender": "أنثى",
        "enrollment": {
            "school_id": 1,
            "school_name": "الياسمين",
            "grade": 4
        }
    }
]
```

## POST /applications (registration)

Guardian only. Needs no active enrollment and at least one document.

Request:

```
POST /api/applications
Content-Type: multipart/form-data

type=registration
student_id=1
to_school_id=3
grade=1
documents[]=@doc.pdf
```

Response `201`:

```json
{
    "id": 1,
    "type": "registration",
    "status": "submitted",
    "grade": "1",
    "student": {
        "id": 1,
        "full_name": "أحمد",
        "birth_date": "2020-12-24",
        "gender": "ذكر"
    },
    "to_school": {
        "id": 3,
        "name": "النور"
    },
    "from_school": null,
    "reason": null,
    "missing_documents": null,
    "due_at": null,
    "hold_expires_at": null,
    "documents": [
        {
            "id": 1,
            "type": "registration",
            "url": "/api/documents/1"
        }
    ],
    "history": [
        {
            "from_status": null,
            "to_status": "submitted",
            "note": "أُرسل الطلب",
            "user": "أم أحمد",
            "created_at": "2026-12-24T12:52:53+00:00"
        }
    ]
}
```

## POST /applications (transfer)

Needs an active enrollment in another school; `from_school` is taken from it. `grade` must equal the current enrollment grade, otherwise 422. Documents are optional.

Request:

```
POST /api/applications
Content-Type: application/json

{"type":"transfer","student_id":2,"to_school_id":3,"grade":4}
```

Response `201`:

```json
{
    "id": 2,
    "type": "transfer",
    "status": "submitted",
    "grade": 4,
    "student": {
        "id": 2,
        "full_name": "ليان",
        "birth_date": "2017-12-24",
        "gender": "أنثى"
    },
    "to_school": {
        "id": 3,
        "name": "النور"
    },
    "from_school": {
        "id": 1,
        "name": "الياسمين"
    },
    "reason": null,
    "missing_documents": null,
    "due_at": null,
    "hold_expires_at": null,
    "documents": [],
    "history": [
        {
            "from_status": null,
            "to_status": "submitted",
            "note": "أُرسل الطلب",
            "user": "أم أحمد",
            "created_at": "2026-12-24T12:52:53+00:00"
        }
    ]
}
```

## POST /applications: no free seat

Response `409`:

```json
{
    "message": "لا توجد شواغر لهذا الصف في المدرسة",
    "exception": "Symfony\\Component\\HttpKernel\\Exception\\HttpException",
    "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Application.php",
    "line": 1441,
    "trace": [
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/helpers.php",
            "line": 67,
            "function": "abort",
            "class": "Illuminate\\Foundation\\Application",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/helpers.php",
            "line": 85,
            "function": "abort"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Services/ApplicationWorkflow.php",
            "line": 178,
            "function": "abort_if"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Services/ApplicationWorkflow.php",
            "line": 62,
            "function": "assertSeatAvailable",
            "class": "App\\Services\\ApplicationWorkflow",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Database/Concerns/ManagesTransactions.php",
            "line": 37,
            "function": "{closure:App\\Services\\ApplicationWorkflow::submit():45}",
            "class": "App\\Services\\ApplicationWorkflow",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Database/DatabaseManager.php",
            "line": 497,
            "function": "transaction",
            "class": "Illuminate\\Database\\Connection",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Support/Facades/Facade.php",
            "line": 365,
            "function": "__call",
            "class": "Illuminate\\Database\\DatabaseManager",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Services/ApplicationWorkflow.php",
            "line": 45,
            "function": "__callStatic",
            "class": "Illuminate\\Support\\Facades\\Facade",
            "type": "::"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Http/Controllers/ApplicationController.php",
            "line": 42,
            "function": "submit",
            "class": "App\\Services\\ApplicationWorkflow",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/ControllerDispatcher.php",
            "line": 43,
            "function": "store",
            "class": "App\\Http\\Controllers\\ApplicationController",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Route.php",
            "line": 283,
            "function": "dispatch",
            "class": "Illuminate\\Routing\\ControllerDispatcher",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Route.php",
            "line": 223,
            "function": "runController",
            "class": "Illuminate\\Routing\\Route",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 822,
            "function": "run",
            "class": "Illuminate\\Routing\\Route",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 181,
            "function": "{closure:Illuminate\\Routing\\Router::runRouteWithinStack():821}",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Middleware/SubstituteBindings.php",
            "line": 49,
            "function": "{closure:Illuminate\\Pipeline\\Pipeline::prepareDestination():179}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Routing\\Middleware\\SubstituteBindings",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Auth/Middleware/Authenticate.php",
            "line": 62,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Auth\\Middleware\\Authenticate",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 140,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 821,
            "function": "then",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 802,
            "function": "runRouteWithinStack",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 768,
            "function": "runRoute",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 758,
            "function": "dispatchToRoute",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 202,
            "function": "dispatch",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 181,
            "function": "{closure:Illuminate\\Foundation\\Http\\Kernel::dispatchToRouter():199}",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TransformsRequest.php",
            "line": 40,
            "function": "{closure:Illuminate\\Pipeline\\Pipeline::prepareDestination():179}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/ConvertEmptyStringsToNull.php",
            "line": 30,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TransformsRequest",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\ConvertEmptyStringsToNull",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TransformsRequest.php",
            "line": 40,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TrimStrings.php",
            "line": 52,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TransformsRequest",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TrimStrings",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/ValidatePostSize.php",
            "line": 28,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\ValidatePostSize",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/PreventRequestsDuringMaintenance.php",
            "line": 109,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\PreventRequestsDuringMaintenance",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/HandleCors.php",
            "line": 73,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\HandleCors",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/TrustProxies.php",
            "line": 63,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\TrustProxies",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/InvokeDeferredCallbacks.php",
            "line": 20,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\InvokeDeferredCallbacks",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/ValidatePathEncoding.php",
            "line": 26,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\ValidatePathEncoding",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 140,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 177,
            "function": "then",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 146,
            "function": "sendRequestThroughRouter",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Application.php",
            "line": 1223,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/public/index.php",
            "line": 20,
            "function": "handleRequest",
            "class": "Illuminate\\Foundation\\Application",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php",
            "line": 23,
            "function": "require_once"
        }
    ]
}
```

## GET /applications

Newest first. A guardian sees their children's applications. A school sees applications sent to it, and transfers out of it only from `no_objection` onward.

Request:

```
GET /api/applications
```

Response `200`:

```json
[
    {
        "id": 2,
        "type": "transfer",
        "status": "accepted",
        "grade": 4,
        "student": {
            "id": 2,
            "full_name": "ليان",
            "birth_date": "2017-12-24",
            "gender": "أنثى"
        },
        "to_school": {
            "id": 3,
            "name": "النور"
        },
        "from_school": {
            "id": 1,
            "name": "الياسمين"
        },
        "reason": null,
        "missing_documents": null,
        "due_at": null,
        "hold_expires_at": "2026-12-31T12:52:53+00:00"
    },
    {
        "id": 1,
        "type": "registration",
        "status": "accepted",
        "grade": 1,
        "student": {
            "id": 1,
            "full_name": "أحمد",
            "birth_date": "2020-12-24",
            "gender": "ذكر"
        },
        "to_school": {
            "id": 3,
            "name": "النور"
        },
        "from_school": null,
        "reason": null,
        "missing_documents": null,
        "due_at": null,
        "hold_expires_at": null
    }
]
```

## GET /applications/{id}

Same visibility as the list. The create and action endpoints return this same shape.

Request:

```
GET /api/applications/2
```

Response `200`:

```json
{
    "id": 2,
    "type": "transfer",
    "status": "accepted",
    "grade": 4,
    "student": {
        "id": 2,
        "full_name": "ليان",
        "birth_date": "2017-12-24",
        "gender": "أنثى"
    },
    "to_school": {
        "id": 3,
        "name": "النور"
    },
    "from_school": {
        "id": 1,
        "name": "الياسمين"
    },
    "reason": null,
    "missing_documents": null,
    "due_at": null,
    "hold_expires_at": "2026-12-31T12:52:53+00:00",
    "documents": [
        {
            "id": 2,
            "type": "transfer_file",
            "url": "/api/documents/2"
        }
    ],
    "history": [
        {
            "from_status": null,
            "to_status": "submitted",
            "note": "أُرسل الطلب",
            "user": "أم أحمد",
            "created_at": "2026-12-24T12:52:53+00:00"
        },
        {
            "from_status": "submitted",
            "to_status": "no_objection",
            "note": "لا مانع",
            "user": "موظف النور",
            "created_at": "2026-12-24T12:52:53+00:00"
        },
        {
            "from_status": "no_objection",
            "to_status": "file_sent",
            "note": "أُرسل ملف النقل",
            "user": "موظف الياسمين",
            "created_at": "2026-12-24T12:52:54+00:00"
        },
        {
            "from_status": "file_sent",
            "to_status": "accepted",
            "note": "تأكيد استلام الملف",
            "user": "موظف النور",
            "created_at": "2026-12-24T12:52:54+00:00"
        }
    ]
}
```

## No permission

Request:

```
GET /api/applications/1   (as yasmin@demo.test)
```

Response `403`:

```json
{
    "message": "ليس لديك صلاحية",
    "exception": "Symfony\\Component\\HttpKernel\\Exception\\HttpException",
    "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Application.php",
    "line": 1441,
    "trace": [
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/helpers.php",
            "line": 67,
            "function": "abort",
            "class": "Illuminate\\Foundation\\Application",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/helpers.php",
            "line": 104,
            "function": "abort"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Http/Controllers/ApplicationController.php",
            "line": 91,
            "function": "abort_unless"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Http/Controllers/ApplicationController.php",
            "line": 26,
            "function": "findVisible",
            "class": "App\\Http\\Controllers\\ApplicationController",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/ControllerDispatcher.php",
            "line": 43,
            "function": "show",
            "class": "App\\Http\\Controllers\\ApplicationController",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Route.php",
            "line": 283,
            "function": "dispatch",
            "class": "Illuminate\\Routing\\ControllerDispatcher",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Route.php",
            "line": 223,
            "function": "runController",
            "class": "Illuminate\\Routing\\Route",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 822,
            "function": "run",
            "class": "Illuminate\\Routing\\Route",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 181,
            "function": "{closure:Illuminate\\Routing\\Router::runRouteWithinStack():821}",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Middleware/SubstituteBindings.php",
            "line": 49,
            "function": "{closure:Illuminate\\Pipeline\\Pipeline::prepareDestination():179}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Routing\\Middleware\\SubstituteBindings",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Auth/Middleware/Authenticate.php",
            "line": 62,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Auth\\Middleware\\Authenticate",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 140,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 821,
            "function": "then",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 802,
            "function": "runRouteWithinStack",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 768,
            "function": "runRoute",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 758,
            "function": "dispatchToRoute",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 202,
            "function": "dispatch",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 181,
            "function": "{closure:Illuminate\\Foundation\\Http\\Kernel::dispatchToRouter():199}",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TransformsRequest.php",
            "line": 40,
            "function": "{closure:Illuminate\\Pipeline\\Pipeline::prepareDestination():179}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/ConvertEmptyStringsToNull.php",
            "line": 30,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TransformsRequest",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\ConvertEmptyStringsToNull",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TransformsRequest.php",
            "line": 40,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TrimStrings.php",
            "line": 52,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TransformsRequest",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TrimStrings",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/ValidatePostSize.php",
            "line": 28,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\ValidatePostSize",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/PreventRequestsDuringMaintenance.php",
            "line": 109,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\PreventRequestsDuringMaintenance",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/HandleCors.php",
            "line": 73,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\HandleCors",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/TrustProxies.php",
            "line": 63,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\TrustProxies",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/InvokeDeferredCallbacks.php",
            "line": 20,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\InvokeDeferredCallbacks",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/ValidatePathEncoding.php",
            "line": 26,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\ValidatePathEncoding",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 140,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 177,
            "function": "then",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 146,
            "function": "sendRequestThroughRouter",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Application.php",
            "line": 1223,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/public/index.php",
            "line": 20,
            "function": "handleRequest",
            "class": "Illuminate\\Foundation\\Application",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php",
            "line": 23,
            "function": "require_once"
        }
    ]
}
```

## GET /documents/{id}

Returns the file itself. Same visibility as its application.

Request:

```
GET /api/documents/1
```

## POST /applications/{id}/accept

Receiving school. Registration: from `submitted` (opens the enrollment) or `conditional` (status only). Transfer: only from `file_sent` (closes the old enrollment, opens the new one).

Request:

```
POST /api/applications/1/accept
```

Response `200`:

```json
{
    "id": 1,
    "type": "registration",
    "status": "accepted",
    "grade": 1,
    "student": {
        "id": 1,
        "full_name": "أحمد",
        "birth_date": "2020-12-24",
        "gender": "ذكر"
    },
    "to_school": {
        "id": 3,
        "name": "النور"
    },
    "from_school": null,
    "reason": null,
    "missing_documents": null,
    "due_at": null,
    "hold_expires_at": null,
    "documents": [
        {
            "id": 1,
            "type": "registration",
            "url": "/api/documents/1"
        }
    ],
    "history": [
        {
            "from_status": null,
            "to_status": "submitted",
            "note": "أُرسل الطلب",
            "user": "أم أحمد",
            "created_at": "2026-12-24T12:52:53+00:00"
        },
        {
            "from_status": "submitted",
            "to_status": "accepted",
            "note": "قُبل الطلب",
            "user": "موظف النور",
            "created_at": "2026-12-24T12:52:53+00:00"
        }
    ]
}
```

## accept (transfer, confirms the file arrived)

Request:

```
POST /api/applications/2/accept
```

Response `200`:

```json
{
    "id": 2,
    "type": "transfer",
    "status": "accepted",
    "grade": 4,
    "student": {
        "id": 2,
        "full_name": "ليان",
        "birth_date": "2017-12-24",
        "gender": "أنثى"
    },
    "to_school": {
        "id": 3,
        "name": "النور"
    },
    "from_school": {
        "id": 1,
        "name": "الياسمين"
    },
    "reason": null,
    "missing_documents": null,
    "due_at": null,
    "hold_expires_at": "2026-12-31T12:52:53+00:00",
    "documents": [
        {
            "id": 2,
            "type": "transfer_file",
            "url": "/api/documents/2"
        }
    ],
    "history": [
        {
            "from_status": null,
            "to_status": "submitted",
            "note": "أُرسل الطلب",
            "user": "أم أحمد",
            "created_at": "2026-12-24T12:52:53+00:00"
        },
        {
            "from_status": "submitted",
            "to_status": "no_objection",
            "note": "لا مانع",
            "user": "موظف النور",
            "created_at": "2026-12-24T12:52:53+00:00"
        },
        {
            "from_status": "no_objection",
            "to_status": "file_sent",
            "note": "أُرسل ملف النقل",
            "user": "موظف الياسمين",
            "created_at": "2026-12-24T12:52:54+00:00"
        },
        {
            "from_status": "file_sent",
            "to_status": "accepted",
            "note": "تأكيد استلام الملف",
            "user": "موظف النور",
            "created_at": "2026-12-24T12:52:54+00:00"
        }
    ]
}
```

## POST /applications/{id}/accept-conditionally

Receiving school, registration in `submitted`. `due_at` must be in the future.

Request:

```
POST /api/applications/3/accept-conditionally
Content-Type: application/json

{"missing_documents":["دفتر العائلة"],"due_at":"2027-01-03"}
```

Response `200`:

```json
{
    "id": 3,
    "type": "registration",
    "status": "conditional",
    "grade": 1,
    "student": {
        "id": 8,
        "full_name": "مؤقت ١",
        "birth_date": "2020-01-01",
        "gender": "ذكر"
    },
    "to_school": {
        "id": 3,
        "name": "النور"
    },
    "from_school": null,
    "reason": null,
    "missing_documents": [
        "دفتر العائلة"
    ],
    "due_at": "2027-01-03T00:00:00+00:00",
    "hold_expires_at": null,
    "documents": [
        {
            "id": 3,
            "type": "registration",
            "url": "/api/documents/3"
        }
    ],
    "history": [
        {
            "from_status": null,
            "to_status": "submitted",
            "note": "أُرسل الطلب",
            "user": "أم أحمد",
            "created_at": "2026-12-24T12:52:54+00:00"
        },
        {
            "from_status": "submitted",
            "to_status": "conditional",
            "note": "قبول شرطي",
            "user": "موظف النور",
            "created_at": "2026-12-24T12:52:54+00:00"
        }
    ]
}
```

## POST /applications/{id}/reject

Receiving school, from `submitted`. `reason` is required.

Request:

```
POST /api/applications/4/reject
Content-Type: application/json

{"reason":"لا توجد شواغر"}
```

Response `200`:

```json
{
    "id": 4,
    "type": "registration",
    "status": "rejected",
    "grade": 1,
    "student": {
        "id": 9,
        "full_name": "مؤقت ٢",
        "birth_date": "2020-01-01",
        "gender": "ذكر"
    },
    "to_school": {
        "id": 3,
        "name": "النور"
    },
    "from_school": null,
    "reason": "لا توجد شواغر",
    "missing_documents": null,
    "due_at": null,
    "hold_expires_at": null,
    "documents": [
        {
            "id": 4,
            "type": "registration",
            "url": "/api/documents/4"
        }
    ],
    "history": [
        {
            "from_status": null,
            "to_status": "submitted",
            "note": "أُرسل الطلب",
            "user": "أم أحمد",
            "created_at": "2026-12-24T12:52:54+00:00"
        },
        {
            "from_status": "submitted",
            "to_status": "rejected",
            "note": "لا توجد شواغر",
            "user": "موظف النور",
            "created_at": "2026-12-24T12:52:54+00:00"
        }
    ]
}
```

## reject without reason

Response `422`:

```json
{
    "message": "البيانات المدخلة غير صحيحة",
    "errors": {
        "reason": [
            "validation.required"
        ]
    }
}
```

## POST /applications/{id}/no-objection

Receiving school, transfer in `submitted`. Rechecks seats and holds one for 7 days (`hold_expires_at`).

Request:

```
POST /api/applications/2/no-objection
```

Response `200`:

```json
{
    "id": 2,
    "type": "transfer",
    "status": "no_objection",
    "grade": 4,
    "student": {
        "id": 2,
        "full_name": "ليان",
        "birth_date": "2017-12-24",
        "gender": "أنثى"
    },
    "to_school": {
        "id": 3,
        "name": "النور"
    },
    "from_school": {
        "id": 1,
        "name": "الياسمين"
    },
    "reason": null,
    "missing_documents": null,
    "due_at": null,
    "hold_expires_at": "2026-12-31T12:52:53+00:00",
    "documents": [],
    "history": [
        {
            "from_status": null,
            "to_status": "submitted",
            "note": "أُرسل الطلب",
            "user": "أم أحمد",
            "created_at": "2026-12-24T12:52:53+00:00"
        },
        {
            "from_status": "submitted",
            "to_status": "no_objection",
            "note": "لا مانع",
            "user": "موظف النور",
            "created_at": "2026-12-24T12:52:53+00:00"
        }
    ]
}
```

## POST /applications/{id}/send-file

Current school, transfer in `no_objection`. At least one document.

Request:

```
POST /api/applications/2/send-file
Content-Type: multipart/form-data

documents[]=@file.pdf
```

Response `200`:

```json
{
    "id": 2,
    "type": "transfer",
    "status": "file_sent",
    "grade": 4,
    "student": {
        "id": 2,
        "full_name": "ليان",
        "birth_date": "2017-12-24",
        "gender": "أنثى"
    },
    "to_school": {
        "id": 3,
        "name": "النور"
    },
    "from_school": {
        "id": 1,
        "name": "الياسمين"
    },
    "reason": null,
    "missing_documents": null,
    "due_at": null,
    "hold_expires_at": "2026-12-31T12:52:53+00:00",
    "documents": [
        {
            "id": 2,
            "type": "transfer_file",
            "url": "/api/documents/2"
        }
    ],
    "history": [
        {
            "from_status": null,
            "to_status": "submitted",
            "note": "أُرسل الطلب",
            "user": "أم أحمد",
            "created_at": "2026-12-24T12:52:53+00:00"
        },
        {
            "from_status": "submitted",
            "to_status": "no_objection",
            "note": "لا مانع",
            "user": "موظف النور",
            "created_at": "2026-12-24T12:52:53+00:00"
        },
        {
            "from_status": "no_objection",
            "to_status": "file_sent",
            "note": "أُرسل ملف النقل",
            "user": "موظف الياسمين",
            "created_at": "2026-12-24T12:52:54+00:00"
        }
    ]
}
```

## No free seat at acceptance

Response `409`:

```json
{
    "message": "لا توجد شواغر لهذا الصف في المدرسة",
    "exception": "Symfony\\Component\\HttpKernel\\Exception\\HttpException",
    "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Application.php",
    "line": 1441,
    "trace": [
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/helpers.php",
            "line": 67,
            "function": "abort",
            "class": "Illuminate\\Foundation\\Application",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/helpers.php",
            "line": 85,
            "function": "abort"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Services/ApplicationWorkflow.php",
            "line": 178,
            "function": "abort_if"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Services/ApplicationWorkflow.php",
            "line": 127,
            "function": "assertSeatAvailable",
            "class": "App\\Services\\ApplicationWorkflow",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Database/Concerns/ManagesTransactions.php",
            "line": 37,
            "function": "{closure:App\\Services\\ApplicationWorkflow::perform():105}",
            "class": "App\\Services\\ApplicationWorkflow",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Database/DatabaseManager.php",
            "line": 497,
            "function": "transaction",
            "class": "Illuminate\\Database\\Connection",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Support/Facades/Facade.php",
            "line": 365,
            "function": "__call",
            "class": "Illuminate\\Database\\DatabaseManager",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Services/ApplicationWorkflow.php",
            "line": 105,
            "function": "__callStatic",
            "class": "Illuminate\\Support\\Facades\\Facade",
            "type": "::"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Http/Controllers/ApplicationController.php",
            "line": 66,
            "function": "perform",
            "class": "App\\Services\\ApplicationWorkflow",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/ControllerDispatcher.php",
            "line": 43,
            "function": "action",
            "class": "App\\Http\\Controllers\\ApplicationController",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Route.php",
            "line": 283,
            "function": "dispatch",
            "class": "Illuminate\\Routing\\ControllerDispatcher",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Route.php",
            "line": 223,
            "function": "runController",
            "class": "Illuminate\\Routing\\Route",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 822,
            "function": "run",
            "class": "Illuminate\\Routing\\Route",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 181,
            "function": "{closure:Illuminate\\Routing\\Router::runRouteWithinStack():821}",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Middleware/SubstituteBindings.php",
            "line": 49,
            "function": "{closure:Illuminate\\Pipeline\\Pipeline::prepareDestination():179}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Routing\\Middleware\\SubstituteBindings",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Auth/Middleware/Authenticate.php",
            "line": 62,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Auth\\Middleware\\Authenticate",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 140,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 821,
            "function": "then",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 802,
            "function": "runRouteWithinStack",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 768,
            "function": "runRoute",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 758,
            "function": "dispatchToRoute",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 202,
            "function": "dispatch",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 181,
            "function": "{closure:Illuminate\\Foundation\\Http\\Kernel::dispatchToRouter():199}",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TransformsRequest.php",
            "line": 40,
            "function": "{closure:Illuminate\\Pipeline\\Pipeline::prepareDestination():179}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/ConvertEmptyStringsToNull.php",
            "line": 30,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TransformsRequest",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\ConvertEmptyStringsToNull",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TransformsRequest.php",
            "line": 40,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TrimStrings.php",
            "line": 52,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TransformsRequest",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TrimStrings",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/ValidatePostSize.php",
            "line": 28,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\ValidatePostSize",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/PreventRequestsDuringMaintenance.php",
            "line": 109,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\PreventRequestsDuringMaintenance",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/HandleCors.php",
            "line": 73,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\HandleCors",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/TrustProxies.php",
            "line": 63,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\TrustProxies",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/InvokeDeferredCallbacks.php",
            "line": 20,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\InvokeDeferredCallbacks",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/ValidatePathEncoding.php",
            "line": 26,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\ValidatePathEncoding",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 140,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 177,
            "function": "then",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 146,
            "function": "sendRequestThroughRouter",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Application.php",
            "line": 1223,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/public/index.php",
            "line": 20,
            "function": "handleRequest",
            "class": "Illuminate\\Foundation\\Application",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php",
            "line": 23,
            "function": "require_once"
        }
    ]
}
```

## Transition not allowed

Response `409`:

```json
{
    "message": "لا يمكن تنفيذ هذه العملية على حالة الطلب الحالية",
    "exception": "Symfony\\Component\\HttpKernel\\Exception\\HttpException",
    "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Application.php",
    "line": 1441,
    "trace": [
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/helpers.php",
            "line": 67,
            "function": "abort",
            "class": "Illuminate\\Foundation\\Application",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/helpers.php",
            "line": 85,
            "function": "abort"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Services/ApplicationWorkflow.php",
            "line": 115,
            "function": "abort_if"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Database/Concerns/ManagesTransactions.php",
            "line": 37,
            "function": "{closure:App\\Services\\ApplicationWorkflow::perform():105}",
            "class": "App\\Services\\ApplicationWorkflow",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Database/DatabaseManager.php",
            "line": 497,
            "function": "transaction",
            "class": "Illuminate\\Database\\Connection",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Support/Facades/Facade.php",
            "line": 365,
            "function": "__call",
            "class": "Illuminate\\Database\\DatabaseManager",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Services/ApplicationWorkflow.php",
            "line": 105,
            "function": "__callStatic",
            "class": "Illuminate\\Support\\Facades\\Facade",
            "type": "::"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/app/Http/Controllers/ApplicationController.php",
            "line": 66,
            "function": "perform",
            "class": "App\\Services\\ApplicationWorkflow",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/ControllerDispatcher.php",
            "line": 43,
            "function": "action",
            "class": "App\\Http\\Controllers\\ApplicationController",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Route.php",
            "line": 283,
            "function": "dispatch",
            "class": "Illuminate\\Routing\\ControllerDispatcher",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Route.php",
            "line": 223,
            "function": "runController",
            "class": "Illuminate\\Routing\\Route",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 822,
            "function": "run",
            "class": "Illuminate\\Routing\\Route",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 181,
            "function": "{closure:Illuminate\\Routing\\Router::runRouteWithinStack():821}",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Middleware/SubstituteBindings.php",
            "line": 49,
            "function": "{closure:Illuminate\\Pipeline\\Pipeline::prepareDestination():179}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Routing\\Middleware\\SubstituteBindings",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Auth/Middleware/Authenticate.php",
            "line": 62,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Auth\\Middleware\\Authenticate",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 140,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 821,
            "function": "then",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 802,
            "function": "runRouteWithinStack",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 768,
            "function": "runRoute",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Routing/Router.php",
            "line": 758,
            "function": "dispatchToRoute",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 202,
            "function": "dispatch",
            "class": "Illuminate\\Routing\\Router",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 181,
            "function": "{closure:Illuminate\\Foundation\\Http\\Kernel::dispatchToRouter():199}",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TransformsRequest.php",
            "line": 40,
            "function": "{closure:Illuminate\\Pipeline\\Pipeline::prepareDestination():179}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/ConvertEmptyStringsToNull.php",
            "line": 30,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TransformsRequest",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\ConvertEmptyStringsToNull",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TransformsRequest.php",
            "line": 40,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/TrimStrings.php",
            "line": 52,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TransformsRequest",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\TrimStrings",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/ValidatePostSize.php",
            "line": 28,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\ValidatePostSize",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/PreventRequestsDuringMaintenance.php",
            "line": 109,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\PreventRequestsDuringMaintenance",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/HandleCors.php",
            "line": 73,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\HandleCors",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/TrustProxies.php",
            "line": 63,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\TrustProxies",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Middleware/InvokeDeferredCallbacks.php",
            "line": 20,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Middleware\\InvokeDeferredCallbacks",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Http/Middleware/ValidatePathEncoding.php",
            "line": 26,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 220,
            "function": "handle",
            "class": "Illuminate\\Http\\Middleware\\ValidatePathEncoding",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Pipeline/Pipeline.php",
            "line": 140,
            "function": "{closure:{closure:Illuminate\\Pipeline\\Pipeline::carry():195}:196}",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 177,
            "function": "then",
            "class": "Illuminate\\Pipeline\\Pipeline",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Http/Kernel.php",
            "line": 146,
            "function": "sendRequestThroughRouter",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/Application.php",
            "line": 1223,
            "function": "handle",
            "class": "Illuminate\\Foundation\\Http\\Kernel",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/public/index.php",
            "line": 20,
            "function": "handleRequest",
            "class": "Illuminate\\Foundation\\Application",
            "type": "->"
        },
        {
            "file": "/home/runner/workspace/artifacts/school-registration/vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php",
            "line": 23,
            "function": "require_once"
        }
    ]
}
```

## Not built yet

`POST /students`, objection, cancellation, expiry of holds, and missing-document upload.
