#include "exams_routes.h"

void ExamsRoutes::setupRoutes(QHttpServer* server) {
    // GET /documents
    server->route("/documents", QHttpServerRequest::Method::Options, [](const QHttpServerRequest &req) {
        Q_UNUSED(req)
        return createCorsResponse("", QHttpServerResponse::StatusCode::Ok);
    });
    server->route("/documents", QHttpServerRequest::Method::Get,
                  [](const QHttpServerRequest &req) {
                      return ExamsRoutes::getExams(req);
                  });

    // POST /documents/uploadExams
    server->route("/documents/stats", QHttpServerRequest::Method::Options, [](const QHttpServerRequest &) {
        return createCorsResponse("", QHttpServerResponse::StatusCode::Ok);
    });
    server->route("/documents/stats", QHttpServerRequest::Method::Get,
                  [](const QHttpServerRequest &req) { return ExamsRoutes::getStats(req); });

    server->route("/documents/uploadExams", QHttpServerRequest::Method::Options, [](const QHttpServerRequest &req) {
        Q_UNUSED(req)
        return createCorsResponse("", QHttpServerResponse::StatusCode::Ok);
    });
    server->route("/documents/uploadExams", QHttpServerRequest::Method::Post,
                  [](const QHttpServerRequest &req) {
                      return ExamsRoutes::uploadExam(req);
                  });

    // GET /documents/view/<id>
    server->route("/documents/view/<arg>", QHttpServerRequest::Method::Options, [](const QString &id, const QHttpServerRequest &req) {
        Q_UNUSED(req)
        return createCorsResponse("", QHttpServerResponse::StatusCode::Ok);
    });
    server->route("/documents/view/<arg>", QHttpServerRequest::Method::Get,
                  [](const QString &id, const QHttpServerRequest &req) {
                      return ExamsRoutes::getExam(req, id);
                  });

    // GET /api/exams/<id>/pdf - Nueva ruta para servir PDF directamente
    server->route("/api/exams/<arg>/pdf", QHttpServerRequest::Method::Options, [](const QString &id, const QHttpServerRequest &req) {
        Q_UNUSED(req)
        return createCorsResponse("", QHttpServerResponse::StatusCode::Ok);
    });
    server->route("/api/exams/<arg>/pdf", QHttpServerRequest::Method::Get,
                  [](const QString &id, const QHttpServerRequest &req) {
                      return ExamsRoutes::viewExam(req, id);
                  });
}

QHttpServerResponse ExamsRoutes::getExams(const QHttpServerRequest &request) {
    QString authHeader = request.value("Authorization");
    if (authHeader.isEmpty()) {
        authHeader = request.value("authorization");
    }
    QString token;
    if (authHeader.startsWith("Bearer ")) {
        token = authHeader.mid(7);
    } else {
        token = request.value("token");
    }
    if (token.isEmpty()) {
        return createCorsResponse("Token required", QHttpServerResponse::StatusCode::BadRequest);
    }

    QJsonObject authorize = jwt_helper::validateJWT(token);
    qDebug() << "authorization:" << authorize;

    if (authorize.isEmpty() || !authorize.contains("role")) {
        return createCorsResponse("Invalid token", QHttpServerResponse::StatusCode::Unauthorized);
    }

    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery q(db);
    if (!q.prepare("SELECT d.*, u.username AS uploaderName FROM documents d "
                   "LEFT JOIN users u ON u.id = d.uploadedby ORDER BY d.uploadedat DESC")) {
        qDebug() << "Prepare error:" << q.lastError().text();
        return createCorsResponse("Database query preparation failed", QHttpServerResponse::StatusCode::InternalServerError);
    }

    if (!q.exec()) {
        qDebug() << "Query error:" << q.lastError().text();
        return createCorsResponse("Database query execution failed", QHttpServerResponse::StatusCode::InternalServerError);
    }

    QJsonArray documentsArr;
    while (q.next()) {
        QJsonObject documentJson;
        documentJson["id"] = q.value("id").toInt();
        documentJson["title"] = q.value("title").toString();
        documentJson["description"] = q.value("description").toString();
        documentJson["subject"] = q.value("subject").toString();
        documentJson["category"] = q.value("category").toString();
        documentJson["difficulty"] = q.value("difficulty").toString();

        // Parsear arrays JSON
        documentJson["topics"] = parseStringToJsonArray(q.value("topics").toString());
        documentJson["tags"] = parseStringToJsonArray(q.value("tags").toString());
        documentJson["prerequisites"] = parseStringToJsonArray(q.value("prerequisites").toString());

        // Información del archivo
        documentJson["fileName"] = q.value("filename").toString();
        documentJson["fileSize"] = q.value("filesize").toLongLong();
        documentJson["pdfContent"] = q.value("filedata").toString(); // Base64 content
        documentJson["pageCount"] = q.value("pagecount").toInt();

        // Estados y permisos
        documentJson["isPublic"] = q.value("ispublic").toBool();
        documentJson["isActive"] = q.value("isactive").toBool();

        // Información de creador
        documentJson["createdBy"] = q.value("uploadedby").toInt();
        documentJson["createdByName"] = q.value("uploaderName").isNull() ? QStringLiteral("Unknown")
                                                                          : q.value("uploaderName").toString();

        // Fechas
        documentJson["createdAt"] = q.value("uploadedat").toDateTime().toString(Qt::ISODate);
        documentJson["updatedAt"] = q.value("updatedat").toDateTime().toString(Qt::ISODate);

        // Estadísticas
        documentJson["totalDownloads"] = q.value("totaldownloads").toInt();
        documentJson["totalViews"] = q.value("totalviews").toInt();
        documentJson["averageRating"] = q.value("averagerating").toDouble();
        documentJson["ratingCount"] = q.value("ratingcount").toInt();

        // Archivos adicionales (vacío por ahora)
        documentJson["additionalFiles"] = QJsonArray();

        documentsArr.append(documentJson);
    }

    return createCorsResponse(documentsArr, QHttpServerResponse::StatusCode::Ok);
}

QHttpServerResponse ExamsRoutes::getExam(const QHttpServerRequest &request, const QString &id) {
    QString authHeader = request.value("Authorization");
    if (authHeader.isEmpty()) {
        authHeader = request.value("authorization");
    }
    QString token;
    if (authHeader.startsWith("Bearer ")) {
        token = authHeader.mid(7);
    } else {
        token = request.value("token");
    }
    if (token.isEmpty()) {
        return createCorsResponse("Token required", QHttpServerResponse::StatusCode::BadRequest);
    }

    QJsonObject authorize = jwt_helper::validateJWT(token);
    qDebug() << "authorization:" << authorize;

    if (authorize.isEmpty() || !authorize.contains("role")) {
        return createCorsResponse("Invalid token", QHttpServerResponse::StatusCode::Unauthorized);
    }

    bool ok;
    int documentId = id.toInt(&ok);
    if (!ok || documentId <= 0) {
        return createCorsResponse("Invalid document ID", QHttpServerResponse::StatusCode::BadRequest);
    }

    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery q(db);

    q.prepare(R"(
        SELECT id, title, description, subject, category, difficulty,
               topics, prerequisites, tags,
               filename, filesize, filedata, pagecount,
               ispublic, isactive,
               uploadedby, uploadedat, updatedat,
               totaldownloads, totalviews, ratingcount, averagerating
        FROM documents WHERE id = ? AND isactive = 1
    )");
    q.addBindValue(documentId);

    if (!q.exec()) {
        qDebug() << "Query error:" << q.lastError().text();
        return createCorsResponse("Database error", QHttpServerResponse::StatusCode::InternalServerError);
    }

    if (!q.next()) {
        return createCorsResponse("Document not found", QHttpServerResponse::StatusCode::NotFound);
    }

    // Verificar permisos de acceso
    int currentUserId = authorize["user_id"].toInt();
    bool isDocumentPublic = q.value("ispublic").toBool();
    int documentOwnerId = q.value("uploadedby").toInt();

    if (!isDocumentPublic && currentUserId != documentOwnerId) {
        return createCorsResponse("Access denied", QHttpServerResponse::StatusCode::Forbidden);
    }

    // Construir respuesta JSON
    QJsonObject documentJson;
    documentJson["id"] = q.value("id").toInt();
    documentJson["title"] = q.value("title").toString();
    documentJson["description"] = q.value("description").toString();
    documentJson["subject"] = q.value("subject").toString();
    documentJson["category"] = q.value("category").toString();
    documentJson["difficulty"] = q.value("difficulty").toString();

    // Parsear arrays JSON
    documentJson["topics"] = parseStringToJsonArray(q.value("topics").toString());
    documentJson["prerequisites"] = parseStringToJsonArray(q.value("prerequisites").toString());
    documentJson["tags"] = parseStringToJsonArray(q.value("tags").toString());

    // Información del archivo
    documentJson["fileName"] = q.value("filename").toString();
    documentJson["fileSize"] = q.value("filesize").toLongLong();
    documentJson["pdfContent"] = q.value("filedata").toString(); // Base64 content
    documentJson["pageCount"] = q.value("pagecount").toInt();

    // Estados y permisos
    documentJson["isPublic"] = q.value("ispublic").toBool();
    documentJson["isActive"] = q.value("isactive").toBool();

    // Información de creador
    documentJson["createdBy"] = q.value("uploadedby").toInt();
    documentJson["createdByName"] = authorize.value("username").toString("Unknown");

    // Fechas
    documentJson["createdAt"] = q.value("uploadedat").toDateTime().toString(Qt::ISODate);
    documentJson["updatedAt"] = q.value("updatedat").toDateTime().toString(Qt::ISODate);

    // Estadísticas
    documentJson["totalDownloads"] = q.value("totaldownloads").toInt();
    documentJson["totalViews"] = q.value("totalviews").toInt();
    documentJson["ratingCount"] = q.value("ratingcount").toInt();
    documentJson["averageRating"] = q.value("averagerating").toDouble();

    // Archivos adicionales (vacío por ahora)
    documentJson["additionalFiles"] = QJsonArray();

    // Incrementar contador de vistas
    QSqlQuery updateQuery(db);
    updateQuery.prepare("UPDATE documents SET totalviews = totalviews + 1 WHERE id = ?");
    updateQuery.addBindValue(documentId);
    updateQuery.exec(); // No fallar si esto no funciona

    return createCorsResponse(documentJson, QHttpServerResponse::StatusCode::Ok);
}

QHttpServerResponse ExamsRoutes::uploadExam(const QHttpServerRequest &request) {
    QString authHeader = request.value("Authorization");
    if (authHeader.isEmpty()) {
        authHeader = request.value("authorization");
    }
    QString token;
    if (authHeader.startsWith("Bearer ")) {
        token = authHeader.mid(7);
    } else {
        token = request.value("token");
    }
    if (token.isEmpty()) {
        return createCorsResponse("Token required", QHttpServerResponse::StatusCode::BadRequest);
    }

    // Validate JWT token
    QJsonObject authorize = jwt_helper::validateJWT(token);
    qDebug() << "authorization:" << authorize;

    if (authorize.isEmpty() || !authorize.contains("role")) {
        return createCorsResponse("Invalid token", QHttpServerResponse::StatusCode::Unauthorized);
    }

    // Check if request is JSON
    QString contentType = request.value("Content-Type");
    if (!contentType.contains("application/json")) {
        return createCorsResponse("Content-Type must be application/json",
                                  QHttpServerResponse::StatusCode::BadRequest);
    }

    // Parse JSON request body
    QByteArray requestBody = request.body();
    QJsonParseError parseError;
    QJsonDocument jsonDoc = QJsonDocument::fromJson(requestBody, &parseError);

    if (parseError.error != QJsonParseError::NoError) {
        return createCorsResponse("Invalid JSON format", QHttpServerResponse::StatusCode::BadRequest);
    }

    if (!jsonDoc.isObject()) {
        return createCorsResponse("JSON must be an object", QHttpServerResponse::StatusCode::BadRequest);
    }

    QJsonObject requestJson = jsonDoc.object();

    // Extract documentData from request
    if (!requestJson.contains("documentData") || !requestJson["documentData"].isObject()) {
        return createCorsResponse("documentData is required", QHttpServerResponse::StatusCode::BadRequest);
    }

    QJsonObject documentData = requestJson["documentData"].toObject();

    // Extract fields from documentData
    QString title = documentData["title"].toString();
    QString description = documentData["description"].toString();
    QString subject = documentData["subject"].toString();
    QString category = documentData["category"].toString();
    QString difficulty = documentData["difficulty"].toString();
    QString fileName = documentData["fileName"].toString();
    qint64 fileSize = documentData["fileSize"].toVariant().toLongLong();
    QString pdfContent = documentData["pdfContent"].toString();
    int pageCount = documentData["pageCount"].toInt();
    bool isPublic = documentData["isPublic"].toBool();
    bool isActive = documentData["isActive"].toBool(true); // Default to true

    QJsonArray topicsArray = documentData["topics"].toArray();
    QJsonArray tagsArray = documentData["tags"].toArray();
    QJsonArray prerequisitesArray = documentData["prerequisites"].toArray();

    // Validate required fields
    if (title.isEmpty()) {
        return createCorsResponse("Title is required", QHttpServerResponse::StatusCode::BadRequest);
    }

    if (subject.isEmpty()) {
        return createCorsResponse("Subject is required", QHttpServerResponse::StatusCode::BadRequest);
    }

    if (category.isEmpty()) {
        return createCorsResponse("Category is required", QHttpServerResponse::StatusCode::BadRequest);
    }

    if (pdfContent.isEmpty()) {
        return createCorsResponse("PDF content is required", QHttpServerResponse::StatusCode::BadRequest);
    }

    if (fileName.isEmpty()) {
        return createCorsResponse("File name is required", QHttpServerResponse::StatusCode::BadRequest);
    }

    // Validate file type
    if (!fileName.toLower().endsWith(".pdf")) {
        return createCorsResponse("Only PDF files are allowed", QHttpServerResponse::StatusCode::BadRequest);
    }

    // Validate category values
    QStringList validCategories = {"exam", "assignment", "lecture-notes", "study-guide", "reference", "practice"};
    if (!validCategories.contains(category.toLower())) {
        return createCorsResponse("Invalid category", QHttpServerResponse::StatusCode::BadRequest);
    }

    // Validate difficulty values (optional field)
    QStringList validDifficulties = {"easy", "medium", "hard"};
    if (!difficulty.isEmpty() && !validDifficulties.contains(difficulty.toLower())) {
        return createCorsResponse("Invalid difficulty level", QHttpServerResponse::StatusCode::BadRequest);
    }

    // Decode base64 content for hash calculation
    QByteArray fileData = QByteArray::fromBase64(pdfContent.toUtf8());
    if (fileData.isEmpty()) {
        return createCorsResponse("Invalid PDF content (base64)", QHttpServerResponse::StatusCode::BadRequest);
    }

    // Calculate file hash for integrity
    QString fileHash = ExamsRoutes::calculateFileHash(fileData);

    // If page count is 0, estimate it
    if (pageCount == 0) {
        pageCount = ExamsRoutes::estimatePDFPageCount(fileData);
    }

    // Get user ID from JWT token
    int createdBy = authorize["userId"].toInt();
    QString createdByName = authorize["username"].toString();

    // Generate unique ID

    // Get current timestamp
    QDateTime now = QDateTime::currentDateTime();
    QString createdAt = now.toString(Qt::ISODate);

    // Insert into database
    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery q(db);

    q.prepare("INSERT INTO documents (title, description, subject, category, difficulty, "
              "topics, tags, prerequisites, filename, filesize, filedata, pagecount, ispublic, "
              "isactive, uploadedby, uploadedat, updatedat, totaldownloads, totalviews, "
              "averagerating, ratingcount, filehash) "
              "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");

    q.addBindValue(title);
    q.addBindValue(description);
    q.addBindValue(subject);
    q.addBindValue(category);
    q.addBindValue(difficulty.isEmpty() ? QVariant() : difficulty);
    q.addBindValue(QJsonDocument(topicsArray).toJson(QJsonDocument::Compact));
    q.addBindValue(QJsonDocument(tagsArray).toJson(QJsonDocument::Compact));
    q.addBindValue(QJsonDocument(prerequisitesArray).toJson(QJsonDocument::Compact));
    q.addBindValue(fileName);
    q.addBindValue(fileSize);
    q.addBindValue(pdfContent); // Store base64 content
    q.addBindValue(pageCount);
    q.addBindValue(isPublic);
    q.addBindValue(isActive);
    q.addBindValue(createdBy);
    q.addBindValue(createdAt);
    q.addBindValue(createdAt); // updatedAt
    q.addBindValue(0); // totalDownloads
    q.addBindValue(0); // totalViews
    q.addBindValue(0.0); // averageRating
    q.addBindValue(0); // ratingCount
    q.addBindValue(fileHash);

    if (!q.exec()) {
        qDebug() << "Insert error:" << q.lastError().text();
        if (q.lastError().text().contains("UNIQUE constraint failed")) {
            return createCorsResponse("This file has already been uploaded",
                                      QHttpServerResponse::StatusCode::Conflict);
        }
        return createCorsResponse("Failed to save document",
                                  QHttpServerResponse::StatusCode::InternalServerError);
    }
    const int documentId = q.lastInsertId().toInt();

    // Create response object matching the expected format
    QJsonObject responseJson;
    responseJson["id"] = documentId;
    responseJson["title"] = title;
    responseJson["description"] = description;
    responseJson["subject"] = subject;
    responseJson["category"] = category;
    if (!difficulty.isEmpty()) {
        responseJson["difficulty"] = difficulty;
    }
    responseJson["topics"] = topicsArray;
    responseJson["tags"] = tagsArray;
    responseJson["prerequisites"] = prerequisitesArray;
    responseJson["fileName"] = fileName;
    responseJson["fileSize"] = fileSize;
    responseJson["pdfContent"] = pdfContent;
    responseJson["pageCount"] = pageCount;
    responseJson["isPublic"] = isPublic;
    responseJson["isActive"] = isActive;
    responseJson["createdBy"] = createdBy;
    responseJson["createdByName"] = createdByName;
    responseJson["createdAt"] = createdAt;
    responseJson["updatedAt"] = createdAt;
    responseJson["totalDownloads"] = 0;
    responseJson["totalViews"] = 0;
    responseJson["averageRating"] = 0;
    responseJson["ratingCount"] = 0;
    responseJson["additionalFiles"] = QJsonArray(); // Empty array

    return createCorsResponse(responseJson, QHttpServerResponse::StatusCode::Created);
}

QHttpServerResponse ExamsRoutes::viewExam(const QHttpServerRequest &request, const QString &id) {
    // Authentication check
    QString authHeader = request.value("Authorization");
    if (authHeader.isEmpty()) {
        authHeader = request.value("authorization");
    }
    QString token;
    if (authHeader.startsWith("Bearer ")) {
        token = authHeader.mid(7);
    } else {
        token = request.value("token");
    }
    if (token.isEmpty()) {
        return createCorsResponse("Token required", QHttpServerResponse::StatusCode::BadRequest);
    }

    // Validate JWT token
    QJsonObject authorize = jwt_helper::validateJWT(token);
    if (authorize.isEmpty() || !authorize.contains("role")) {
        return createCorsResponse("Invalid token", QHttpServerResponse::StatusCode::Unauthorized);
    }

    // Validate and convert ID parameter
    bool ok;
    int documentId = id.toInt(&ok);
    if (!ok || documentId <= 0) {
        return createCorsResponse("Invalid document ID", QHttpServerResponse::StatusCode::BadRequest);
    }

    // Query database to get document info and check permissions
    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery q(db);

    q.prepare("SELECT filedata, filename, ispublic, uploadedby, isactive "
              "FROM documents "
              "WHERE id = ? AND isactive = 1");
    q.addBindValue(documentId);

    if (!q.exec()) {
        qDebug() << "Query error:" << q.lastError().text();
        return createCorsResponse("Database error", QHttpServerResponse::StatusCode::InternalServerError);
    }

    if (!q.next()) {
        return createCorsResponse("Document not found", QHttpServerResponse::StatusCode::NotFound);
    }

    // Check access permissions
    int currentUserId = authorize["user_id"].toInt();
    bool isDocumentPublic = q.value("ispublic").toBool();
    int documentOwnerId = q.value("uploadedby").toInt();

    if (!isDocumentPublic && currentUserId != documentOwnerId) {
        return createCorsResponse("Access denied", QHttpServerResponse::StatusCode::Forbidden);
    }

    // Get file information
    QString base64Content = q.value("filedata").toString();
    QString originalFileName = q.value("filename").toString();

    if (base64Content.isEmpty()) {
        qDebug() << "Empty PDF content for document ID:" << documentId;
        return createCorsResponse("PDF content not available", QHttpServerResponse::StatusCode::NotFound);
    }

    // Decode base64 content
    QByteArray pdfData = QByteArray::fromBase64(base64Content.toUtf8());
    if (pdfData.isEmpty()) {
        qDebug() << "Failed to decode base64 PDF content for document ID:" << documentId;
        return createCorsResponse("Invalid PDF content", QHttpServerResponse::StatusCode::InternalServerError);
    }

    // Create response with PDF content
    QHttpServerResponse response("application/pdf", pdfData);
    // Set headers for PDF viewing
    QString safeName = originalFileName;
    safeName.remove('"').remove('\r').remove('\n');
    addResponseHeader(response, "Content-Disposition",
                      QString("inline; filename=\"%1\"").arg(safeName).toUtf8());
    addResponseHeader(response, "Cache-Control", "public, max-age=3600");
    addCorsHeaders(response);

    // Update view count
    QSqlQuery updateQuery(db);
    updateQuery.prepare("UPDATE documents SET totalviews = totalviews + 1 WHERE id = ?");
    updateQuery.addBindValue(documentId);
    updateQuery.exec(); // Don't fail if this doesn't work

    qDebug() << "PDF served successfully from database. Document ID:" << documentId << "Size:" << pdfData.size() << "bytes";

    return response;
}

// HELPER FUNCTIONS
QJsonArray ExamsRoutes::parseStringToJsonArray(const QString &str) {
    if (str.isEmpty()) {
        return QJsonArray();
    }

    QString trimmedStr = str.trimmed();
    if (!trimmedStr.startsWith("[") || !trimmedStr.endsWith("]")) {
        return QJsonArray();
    }

    QJsonParseError parseError;
    QJsonDocument doc = QJsonDocument::fromJson(trimmedStr.toUtf8(), &parseError);

    if (parseError.error != QJsonParseError::NoError) {
        qDebug() << "JSON parse error:" << parseError.errorString() << "for string:" << str;
        return QJsonArray();
    }

    if (doc.isArray()) {
        return doc.array();
    }

    return QJsonArray();
}

QString ExamsRoutes::calculateFileHash(const QByteArray &data) {
    return QCryptographicHash::hash(data, QCryptographicHash::Sha256).toHex();
}

int ExamsRoutes::estimatePDFPageCount(const QByteArray &pdfData) {
    // Simple heuristic: count "/Page" occurrences in PDF
    // In production, use a proper PDF library like Poppler-Qt5
    QString pdfString = QString::fromLatin1(pdfData);
    int pageCount = pdfString.count("/Page");
    return pageCount > 0 ? pageCount : 1; // At least 1 page
}

QHttpServerResponse ExamsRoutes::getStats(const QHttpServerRequest &request)
{
    if (jwt_helper::authenticate(request).isEmpty())
        return createCorsResponse("Invalid or expired token", QHttpServerResponse::StatusCode::Unauthorized);

    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery q(db);
    if (!q.exec("SELECT COUNT(*), COALESCE(SUM(totalviews), 0), COALESCE(SUM(totaldownloads), 0), "
                "COALESCE(AVG(NULLIF(averagerating, 0)), 0) FROM documents")) {
        qDebug() << "Document stats error:" << q.lastError().text();
        return createCorsResponse("Database error", QHttpServerResponse::StatusCode::InternalServerError);
    }
    q.next();

    QJsonObject stats;
    stats["totalDocuments"] = q.value(0).toInt();
    stats["totalViews"] = q.value(1).toInt();
    stats["totalDownloads"] = q.value(2).toInt();
    stats["averageRating"] = qRound(q.value(3).toDouble() * 10) / 10.0;
    stats["recentViews"] = QJsonArray();

    QJsonArray categories;
    QSqlQuery cat(db);
    if (cat.exec("SELECT COALESCE(category, 'other'), COUNT(*), COALESCE(SUM(totalviews), 0), "
                 "COALESCE(SUM(totaldownloads), 0) FROM documents GROUP BY 1 ORDER BY 2 DESC")) {
        while (cat.next()) {
            QJsonObject c;
            c["category"] = cat.value(0).toString();
            c["documentsCount"] = cat.value(1).toInt();
            c["totalViews"] = cat.value(2).toInt();
            c["totalDownloads"] = cat.value(3).toInt();
            categories.append(c);
        }
    }
    stats["categoryBreakdown"] = categories;

    QJsonArray subjects;
    QSqlQuery sub(db);
    if (sub.exec("SELECT COALESCE(NULLIF(subject, ''), 'General'), COUNT(*), "
                 "COALESCE(AVG(NULLIF(averagerating, 0)), 0), COALESCE(SUM(totalviews), 0) "
                 "FROM documents GROUP BY 1 ORDER BY 2 DESC")) {
        while (sub.next()) {
            QJsonObject s;
            s["subject"] = sub.value(0).toString();
            s["documentsCount"] = sub.value(1).toInt();
            s["averageRating"] = qRound(sub.value(2).toDouble() * 10) / 10.0;
            s["totalViews"] = sub.value(3).toInt();
            subjects.append(s);
        }
    }
    stats["subjectBreakdown"] = subjects;

    QJsonArray top;
    QSqlQuery t(db);
    if (t.exec("SELECT id, title, totalviews, totaldownloads, averagerating FROM documents "
               "ORDER BY totalviews DESC, totaldownloads DESC LIMIT 5")) {
        while (t.next()) {
            QJsonObject d;
            d["id"] = t.value(0).toInt();
            d["title"] = t.value(1).toString();
            d["views"] = t.value(2).toInt();
            d["downloads"] = t.value(3).toInt();
            d["rating"] = t.value(4).toDouble();
            top.append(d);
        }
    }
    stats["topDocuments"] = top;

    return createCorsResponse(stats, QHttpServerResponse::StatusCode::Ok);
}
