#include "forum_routes.h"

#include "jwt_helper.h"

#include <QDateTime>
#include <QJsonArray>
#include <QSqlDatabase>
#include <QSqlError>
#include <QUrlQuery>
#include <QtMath>

namespace {
const QHttpServerResponse::StatusCode Ok = QHttpServerResponse::StatusCode::Ok;

QString isoUtc(const QVariant &v)
{
    QDateTime dt = v.toDateTime();
    if (!dt.isValid())
        return {};
    dt.setTimeSpec(Qt::UTC); // SQLite CURRENT_TIMESTAMP is UTC
    return dt.toString(Qt::ISODateWithMs);
}

QJsonArray splitTags(const QString &tags)
{
    QJsonArray arr;
    for (const QString &t : tags.split(',', Qt::SkipEmptyParts))
        arr.append(t.trimmed());
    return arr;
}

QHttpServerResponse dbError(const QSqlQuery &q)
{
    qDebug() << "Forum query error:" << q.lastError().text();
    return createCorsResponse("Database error", QHttpServerResponse::StatusCode::InternalServerError);
}

bool parseId(const QString &text, int &out)
{
    bool ok = false;
    out = text.toInt(&ok);
    return ok && out > 0;
}

// Shared OPTIONS handler
auto preflight = [](const QHttpServerRequest &) { return createCorsResponse("", Ok); };
auto preflightId = [](const QString &, const QHttpServerRequest &) { return createCorsResponse("", Ok); };
} // namespace

void ForumRoutes::setupRoutes(QHttpServer *server)
{
    using M = QHttpServerRequest::Method;

    server->route("/forum/posts", M::Options, preflight);
    server->route("/forum/posts", M::Get, [](const QHttpServerRequest &r) { return getPosts(r); });
    server->route("/forum/posts", M::Post, [](const QHttpServerRequest &r) { return createPost(r); });

    server->route("/forum/posts/<arg>", M::Options, preflightId);
    server->route("/forum/posts/<arg>", M::Get,
                  [](const QString &id, const QHttpServerRequest &r) { return getPost(r, id); });

    server->route("/forum/posts/<arg>/comments", M::Options, preflightId);
    server->route("/forum/posts/<arg>/comments", M::Get,
                  [](const QString &id, const QHttpServerRequest &r) { return getPostComments(r, id); });
    server->route("/forum/posts/<arg>/comments", M::Post,
                  [](const QString &id, const QHttpServerRequest &r) { return createComment(r, id); });

    server->route("/forum/posts/<arg>/vote", M::Options, preflightId);
    server->route("/forum/posts/<arg>/vote", M::Post,
                  [](const QString &id, const QHttpServerRequest &r) { return votePost(r, id); });

    server->route("/forum/categories", M::Options, preflight);
    server->route("/forum/categories", M::Get, [](const QHttpServerRequest &r) { return getCategories(r); });

    server->route("/forum/search", M::Options, preflight);
    server->route("/forum/search", M::Get, [](const QHttpServerRequest &r) { return searchForum(r); });

    server->route("/forum/stats", M::Options, preflight);
    server->route("/forum/stats", M::Get, [](const QHttpServerRequest &r) { return getForumStats(r); });
}

QString ForumRoutes::postSelectSql(const QString &whereOrderLimit)
{
    // :uid is the viewing user's id (0 when anonymous) for userVote
    return QStringLiteral(
               "SELECT p.id, p.authorId, u.username AS authorName, p.title, p.content, p.categoryId, "
               "c.name AS categoryName, c.color AS categoryColor, p.tags, p.views, p.isSticky, p.isLocked, "
               "p.acceptedAnswerId, p.lastActivityAt, p.createdAt, p.updatedAt, "
               "(SELECT COUNT(*) FROM forum_votes v WHERE v.postId = p.id AND v.vote = 1) AS votesUp, "
               "(SELECT COUNT(*) FROM forum_votes v WHERE v.postId = p.id AND v.vote = -1) AS votesDown, "
               "(SELECT COUNT(*) FROM forum_comments fc WHERE fc.postId = p.id) AS commentCount, "
               "(SELECT v.vote FROM forum_votes v WHERE v.postId = p.id AND v.userId = :uid) AS myVote "
               "FROM forum_posts p "
               "LEFT JOIN users u ON u.id = p.authorId "
               "LEFT JOIN forum_categories c ON c.id = p.categoryId ")
           + whereOrderLimit;
}

QJsonObject ForumRoutes::postFromQuery(const QSqlQuery &q)
{
    QJsonObject post;
    post["id"] = q.value("id").toInt();
    post["authorId"] = q.value("authorId").toInt();
    post["authorName"] = q.value("authorName").isNull() ? QStringLiteral("Deleted user")
                                                         : q.value("authorName").toString();
    post["title"] = q.value("title").toString();
    post["content"] = q.value("content").toString();
    post["categoryId"] = q.value("categoryId").toInt();
    post["categoryName"] = q.value("categoryName").toString();
    post["categoryColor"] = q.value("categoryColor").toString();
    post["tags"] = splitTags(q.value("tags").toString());
    post["views"] = q.value("views").toInt();
    post["votesUp"] = q.value("votesUp").toInt();
    post["votesDown"] = q.value("votesDown").toInt();
    const int myVote = q.value("myVote").toInt();
    post["userVote"] = myVote == 1 ? QJsonValue("up") : myVote == -1 ? QJsonValue("down") : QJsonValue();
    post["commentCount"] = q.value("commentCount").toInt();
    post["isSticky"] = q.value("isSticky").toInt() != 0;
    post["isLocked"] = q.value("isLocked").toInt() != 0;
    post["isAnswered"] = !q.value("acceptedAnswerId").isNull() || q.value("commentCount").toInt() > 0;
    if (!q.value("acceptedAnswerId").isNull())
        post["acceptedAnswerId"] = q.value("acceptedAnswerId").toInt();
    post["lastActivityAt"] = isoUtc(q.value("lastActivityAt"));
    post["createdAt"] = isoUtc(q.value("createdAt"));
    post["updatedAt"] = isoUtc(q.value("updatedAt"));
    return post;
}

QHttpServerResponse ForumRoutes::getPosts(const QHttpServerRequest &request)
{
    const QUrlQuery params = request.query();
    const int viewer = jwt_helper::authenticate(request).value("userId").toInt();

    const int page = qMax(1, params.queryItemValue("page").toInt());
    int limit = params.queryItemValue("limit").toInt();
    if (limit <= 0 || limit > 100)
        limit = 20;
    const int categoryId = params.queryItemValue("categoryId").toInt();
    const QString sortBy = params.queryItemValue("sortBy");

    QStringList where;
    if (categoryId > 0)
        where << "p.categoryId = :cat";
    if (sortBy == "answered")
        where << "(p.acceptedAnswerId IS NOT NULL OR EXISTS (SELECT 1 FROM forum_comments x WHERE x.postId = p.id))";
    else if (sortBy == "unanswered")
        where << "(p.acceptedAnswerId IS NULL AND NOT EXISTS (SELECT 1 FROM forum_comments x WHERE x.postId = p.id))";
    const QString whereSql = where.isEmpty() ? QString() : "WHERE " + where.join(" AND ") + " ";

    const QString order = sortBy == "popular"
                              ? "ORDER BY p.isSticky DESC, (votesUp - votesDown) DESC, commentCount DESC, p.views DESC "
                              : "ORDER BY p.isSticky DESC, p.lastActivityAt DESC ";

    QSqlDatabase db = QSqlDatabase::database();

    QSqlQuery count(db);
    count.prepare("SELECT COUNT(*) FROM forum_posts p " + whereSql);
    if (categoryId > 0)
        count.bindValue(":cat", categoryId);
    if (!count.exec())
        return dbError(count);
    const int total = count.next() ? count.value(0).toInt() : 0;

    QSqlQuery q(db);
    q.prepare(postSelectSql(whereSql + order + "LIMIT :limit OFFSET :offset"));
    q.bindValue(":uid", viewer);
    if (categoryId > 0)
        q.bindValue(":cat", categoryId);
    q.bindValue(":limit", limit);
    q.bindValue(":offset", (page - 1) * limit);
    if (!q.exec())
        return dbError(q);

    QJsonArray posts;
    while (q.next())
        posts.append(postFromQuery(q));

    QJsonObject body;
    body["posts"] = posts;
    body["total"] = total;
    body["page"] = page;
    body["totalPages"] = qMax(1, static_cast<int>(qCeil(total / static_cast<double>(limit))));
    return createCorsResponse(body, Ok);
}

QHttpServerResponse ForumRoutes::getPost(const QHttpServerRequest &request, const QString &id)
{
    int postId = 0;
    if (!parseId(id, postId))
        return createCorsResponse("Invalid post id", QHttpServerResponse::StatusCode::BadRequest);

    const int viewer = jwt_helper::authenticate(request).value("userId").toInt();
    QSqlDatabase db = QSqlDatabase::database();

    QSqlQuery bump(db);
    bump.prepare("UPDATE forum_posts SET views = views + 1 WHERE id = ?");
    bump.addBindValue(postId);
    bump.exec();

    QSqlQuery q(db);
    q.prepare(postSelectSql("WHERE p.id = :id"));
    q.bindValue(":uid", viewer);
    q.bindValue(":id", postId);
    if (!q.exec())
        return dbError(q);
    if (!q.next())
        return createCorsResponse("Post not found", QHttpServerResponse::StatusCode::NotFound);
    return createCorsResponse(postFromQuery(q), Ok);
}

QHttpServerResponse ForumRoutes::createPost(const QHttpServerRequest &request)
{
    const QJsonObject auth = jwt_helper::authenticate(request);
    if (auth.isEmpty())
        return createCorsResponse("Invalid or expired token", QHttpServerResponse::StatusCode::Unauthorized);

    const QJsonObject json = QJsonDocument::fromJson(request.body()).object();
    const QString title = json.value("title").toString().trimmed();
    const QString content = json.value("content").toString().trimmed();
    const int categoryId = json.value("categoryId").toInt();

    QStringList tags;
    for (const QJsonValue &t : json.value("tags").toArray()) {
        const QString tag = t.toString().trimmed().remove(',');
        if (!tag.isEmpty() && !tags.contains(tag, Qt::CaseInsensitive) && tags.size() < 8)
            tags << tag.left(30);
    }

    if (title.length() < 5 || title.length() > 200)
        return createCorsResponse("Title must be between 5 and 200 characters", QHttpServerResponse::StatusCode::BadRequest);
    if (content.length() < 10 || content.length() > 20000)
        return createCorsResponse("Content must be between 10 and 20000 characters", QHttpServerResponse::StatusCode::BadRequest);

    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery cat(db);
    cat.prepare("SELECT 1 FROM forum_categories WHERE id = ?");
    cat.addBindValue(categoryId);
    if (!cat.exec())
        return dbError(cat);
    if (!cat.next())
        return createCorsResponse("Unknown category", QHttpServerResponse::StatusCode::BadRequest);

    QSqlQuery insert(db);
    insert.prepare("INSERT INTO forum_posts (authorId, categoryId, title, content, tags) VALUES (?, ?, ?, ?, ?)");
    insert.addBindValue(auth.value("userId").toInt());
    insert.addBindValue(categoryId);
    insert.addBindValue(title);
    insert.addBindValue(content);
    insert.addBindValue(tags.join(','));
    if (!insert.exec())
        return dbError(insert);

    QSqlQuery q(db);
    q.prepare(postSelectSql("WHERE p.id = :id"));
    q.bindValue(":uid", auth.value("userId").toInt());
    q.bindValue(":id", insert.lastInsertId().toInt());
    if (!q.exec() || !q.next())
        return dbError(q);
    return createCorsResponse(postFromQuery(q), QHttpServerResponse::StatusCode::Created);
}

QHttpServerResponse ForumRoutes::getPostComments(const QHttpServerRequest &request, const QString &id)
{
    Q_UNUSED(request)
    int postId = 0;
    if (!parseId(id, postId))
        return createCorsResponse("Invalid post id", QHttpServerResponse::StatusCode::BadRequest);

    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery q(db);
    q.prepare("SELECT fc.id, fc.postId, fc.authorId, fc.parentCommentId, fc.content, fc.createdAt, fc.updatedAt, "
              "u.username, u.role, p.acceptedAnswerId "
              "FROM forum_comments fc "
              "LEFT JOIN users u ON u.id = fc.authorId "
              "JOIN forum_posts p ON p.id = fc.postId "
              "WHERE fc.postId = ? ORDER BY fc.createdAt ASC, fc.id ASC");
    q.addBindValue(postId);
    if (!q.exec())
        return dbError(q);

    QJsonArray comments;
    while (q.next()) {
        QJsonObject c;
        c["id"] = q.value("id").toInt();
        c["postId"] = q.value("postId").toInt();
        c["authorId"] = q.value("authorId").toInt();
        c["authorName"] = q.value("username").isNull() ? QStringLiteral("Deleted user") : q.value("username").toString();
        c["authorRole"] = q.value("role").toString();
        c["content"] = q.value("content").toString();
        c["votesUp"] = 0;
        c["votesDown"] = 0;
        c["isAcceptedAnswer"] = !q.value("acceptedAnswerId").isNull()
                                && q.value("acceptedAnswerId").toInt() == q.value("id").toInt();
        if (!q.value("parentCommentId").isNull())
            c["parentCommentId"] = q.value("parentCommentId").toInt();
        c["replies"] = QJsonArray();
        c["createdAt"] = isoUtc(q.value("createdAt"));
        c["updatedAt"] = isoUtc(q.value("updatedAt"));
        comments.append(c);
    }
    return createCorsResponse(comments, Ok);
}

QHttpServerResponse ForumRoutes::createComment(const QHttpServerRequest &request, const QString &id)
{
    const QJsonObject auth = jwt_helper::authenticate(request);
    if (auth.isEmpty())
        return createCorsResponse("Invalid or expired token", QHttpServerResponse::StatusCode::Unauthorized);

    int postId = 0;
    if (!parseId(id, postId))
        return createCorsResponse("Invalid post id", QHttpServerResponse::StatusCode::BadRequest);

    const QJsonObject json = QJsonDocument::fromJson(request.body()).object();
    const QString content = json.value("content").toString().trimmed();
    if (content.isEmpty() || content.length() > 10000)
        return createCorsResponse("Comment must be between 1 and 10000 characters", QHttpServerResponse::StatusCode::BadRequest);

    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery post(db);
    post.prepare("SELECT isLocked FROM forum_posts WHERE id = ?");
    post.addBindValue(postId);
    if (!post.exec())
        return dbError(post);
    if (!post.next())
        return createCorsResponse("Post not found", QHttpServerResponse::StatusCode::NotFound);
    if (post.value(0).toInt() != 0)
        return createCorsResponse("This discussion is locked", QHttpServerResponse::StatusCode::Forbidden);

    const int userId = auth.value("userId").toInt();
    QSqlQuery insert(db);
    insert.prepare("INSERT INTO forum_comments (postId, authorId, content) VALUES (?, ?, ?)");
    insert.addBindValue(postId);
    insert.addBindValue(userId);
    insert.addBindValue(content);
    if (!insert.exec())
        return dbError(insert);

    QSqlQuery touch(db);
    touch.prepare("UPDATE forum_posts SET lastActivityAt = CURRENT_TIMESTAMP WHERE id = ?");
    touch.addBindValue(postId);
    touch.exec();

    QSqlQuery user(db);
    user.prepare("SELECT username, role FROM users WHERE id = ?");
    user.addBindValue(userId);
    user.exec();
    const bool hasUser = user.next();

    const QString now = QDateTime::currentDateTimeUtc().toString(Qt::ISODateWithMs);
    QJsonObject c;
    c["id"] = insert.lastInsertId().toInt();
    c["postId"] = postId;
    c["authorId"] = userId;
    c["authorName"] = hasUser ? user.value(0).toString() : QString();
    c["authorRole"] = hasUser ? user.value(1).toString() : QString();
    c["content"] = content;
    c["votesUp"] = 0;
    c["votesDown"] = 0;
    c["isAcceptedAnswer"] = false;
    c["replies"] = QJsonArray();
    c["createdAt"] = now;
    c["updatedAt"] = now;
    return createCorsResponse(c, QHttpServerResponse::StatusCode::Created);
}

QHttpServerResponse ForumRoutes::getCategories(const QHttpServerRequest &request)
{
    Q_UNUSED(request)
    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery q(db);
    if (!q.exec("SELECT c.id, c.name, c.description, c.color, c.icon, "
                "(SELECT COUNT(*) FROM forum_posts p WHERE p.categoryId = c.id) AS postCount "
                "FROM forum_categories c ORDER BY c.sortOrder, c.id"))
        return dbError(q);

    QJsonArray categories;
    while (q.next()) {
        QJsonObject c;
        c["id"] = q.value("id").toInt();
        c["name"] = q.value("name").toString();
        c["description"] = q.value("description").toString();
        c["color"] = q.value("color").toString();
        c["icon"] = q.value("icon").toString();
        c["postCount"] = q.value("postCount").toInt();
        categories.append(c);
    }
    return createCorsResponse(categories, Ok);
}

QHttpServerResponse ForumRoutes::votePost(const QHttpServerRequest &request, const QString &id)
{
    const QJsonObject auth = jwt_helper::authenticate(request);
    if (auth.isEmpty())
        return createCorsResponse("Invalid or expired token", QHttpServerResponse::StatusCode::Unauthorized);

    int postId = 0;
    if (!parseId(id, postId))
        return createCorsResponse("Invalid post id", QHttpServerResponse::StatusCode::BadRequest);

    const QString voteType = QJsonDocument::fromJson(request.body()).object().value("voteType").toString();
    if (voteType != "up" && voteType != "down")
        return createCorsResponse("voteType must be 'up' or 'down'", QHttpServerResponse::StatusCode::BadRequest);
    const int vote = voteType == "up" ? 1 : -1;
    const int userId = auth.value("userId").toInt();

    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery exists(db);
    exists.prepare("SELECT 1 FROM forum_posts WHERE id = ?");
    exists.addBindValue(postId);
    if (!exists.exec())
        return dbError(exists);
    if (!exists.next())
        return createCorsResponse("Post not found", QHttpServerResponse::StatusCode::NotFound);

    // Same vote again toggles it off; otherwise insert or switch
    QSqlQuery current(db);
    current.prepare("SELECT vote FROM forum_votes WHERE postId = ? AND userId = ?");
    current.addBindValue(postId);
    current.addBindValue(userId);
    if (!current.exec())
        return dbError(current);

    QSqlQuery write(db);
    QJsonValue userVote = voteType;
    if (current.next() && current.value(0).toInt() == vote) {
        write.prepare("DELETE FROM forum_votes WHERE postId = ? AND userId = ?");
        write.addBindValue(postId);
        write.addBindValue(userId);
        userVote = QJsonValue();
    } else {
        write.prepare("INSERT INTO forum_votes (postId, userId, vote) VALUES (?, ?, ?) "
                      "ON CONFLICT(postId, userId) DO UPDATE SET vote = excluded.vote");
        write.addBindValue(postId);
        write.addBindValue(userId);
        write.addBindValue(vote);
    }
    if (!write.exec())
        return dbError(write);

    QSqlQuery counts(db);
    counts.prepare("SELECT SUM(vote = 1), SUM(vote = -1) FROM forum_votes WHERE postId = ?");
    counts.addBindValue(postId);
    if (!counts.exec())
        return dbError(counts);
    counts.next();

    QJsonObject newCount;
    newCount["up"] = counts.value(0).toInt();
    newCount["down"] = counts.value(1).toInt();
    QJsonObject body;
    body["success"] = true;
    body["newVoteCount"] = newCount;
    body["userVote"] = userVote;
    return createCorsResponse(body, Ok);
}

QHttpServerResponse ForumRoutes::searchForum(const QHttpServerRequest &request)
{
    const QUrlQuery params = request.query();
    const QString term = params.queryItemValue("q", QUrl::FullyDecoded).trimmed();
    const int viewer = jwt_helper::authenticate(request).value("userId").toInt();
    if (term.isEmpty())
        return createCorsResponse(QJsonArray(), Ok);

    QString escaped = term;
    escaped.replace('\\', "\\\\").replace('%', "\\%").replace('_', "\\_");
    const QString like = "%" + escaped + "%";

    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery q(db);
    q.prepare(postSelectSql("WHERE p.title LIKE :q ESCAPE '\\' OR p.content LIKE :q ESCAPE '\\' "
                            "OR p.tags LIKE :q ESCAPE '\\' ORDER BY p.lastActivityAt DESC LIMIT 50"));
    q.bindValue(":uid", viewer);
    q.bindValue(":q", like);
    if (!q.exec())
        return dbError(q);

    QJsonArray posts;
    while (q.next())
        posts.append(postFromQuery(q));
    return createCorsResponse(posts, Ok);
}

QHttpServerResponse ForumRoutes::getForumStats(const QHttpServerRequest &request)
{
    Q_UNUSED(request)
    QSqlDatabase db = QSqlDatabase::database();
    QSqlQuery q(db);
    if (!q.exec("SELECT (SELECT COUNT(*) FROM forum_posts), (SELECT COUNT(*) FROM forum_comments), "
                "(SELECT COUNT(DISTINCT authorId) FROM ("
                "  SELECT authorId FROM forum_posts UNION ALL SELECT authorId FROM forum_comments))"))
        return dbError(q);
    q.next();

    QJsonObject stats;
    stats["totalPosts"] = q.value(0).toInt();
    stats["totalComments"] = q.value(1).toInt();
    stats["activeUsers"] = q.value(2).toInt();

    QSqlQuery top(db);
    if (!top.exec("SELECT u.id, u.username, "
                  "(SELECT COUNT(*) FROM forum_posts p WHERE p.authorId = u.id) AS postCount, "
                  "(SELECT COUNT(*) FROM forum_comments c WHERE c.authorId = u.id) AS commentCount "
                  "FROM users u WHERE postCount + commentCount > 0 "
                  "ORDER BY postCount * 2 + commentCount DESC LIMIT 5"))
        return dbError(top);

    QJsonArray contributors;
    while (top.next()) {
        QJsonObject c;
        c["id"] = top.value("id").toInt();
        c["username"] = top.value("username").toString();
        c["postCount"] = top.value("postCount").toInt();
        c["commentCount"] = top.value("commentCount").toInt();
        contributors.append(c);
    }
    stats["topContributors"] = contributors;
    return createCorsResponse(stats, Ok);
}
