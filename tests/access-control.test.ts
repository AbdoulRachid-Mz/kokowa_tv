// Accès aux données personnelles : ce qu'un anonyme, un autre utilisateur ou
// l'équipe peut lire. Écrit uniquement dans une base locale de test.
import { setTestActor } from "./helpers/mock-staff-session";
import { isDisposableDatabase } from "./helpers/local-database";
import { beforeEach, describe, expect, it, mock } from "bun:test";
import { NextRequest } from "next/server";

mock.module("next/cache", () => ({
  revalidatePath: () => {},
  revalidateTag: () => {},
  unstable_cache: (fn: unknown) => fn,
}));

const { query } = await import("@/lib/db/neon-client");
const messages = await import("@/actions/messages");
const notifications = await import("@/actions/notifications");
const interactions = await import("@/actions/interactions");
const users = await import("@/actions/users");
const { getEntities } = await import("@/actions/entities");
const { getStats, getRecentActivities } = await import("@/actions/stats");
const { getEditionFighters } = await import("@/actions/editions");
const { getUserByAuthId } = await import("@/lib/server/user-queries");
const { cleanHtml } = await import("@/lib/sanitize-html");

const refusal = (promise: Promise<unknown>) =>
  promise.then(() => "autorisé", (error: Error) => error.name);
const ALICE = 1, BOB = 2, EVE = 3;

describe.skipIf(!isDisposableDatabase)("Contrôle d'accès", () => {
  beforeEach(async () => {
    for (const sql of [
      "TRUNCATE users, messages, notifications, interactions CASCADE",
      `INSERT INTO users (id, auth_id, username, email, password_hash) VALUES
        (1, 'alice', 'alice', 'a@t.t', 'SECRET'), (2, 'bob', 'bob', 'b@t.t', 'SECRET'), (3, 'eve', 'eve', 'e@t.t', 'SECRET')`,
      `INSERT INTO messages (id, content, message_type, entity_type, entity_id, author_id, recipient_id) VALUES
        (1, 'privé', 'direct_message', NULL, NULL, 1, 2), (2, 'public', 'comment', 'article', 1, 1, NULL)`,
      `INSERT INTO notifications (id, user_id, title, message, notification_type) VALUES (1, 1, 't', 'm', 'message')`,
      `INSERT INTO interactions (id, user_id, entity_type, entity_id, interaction_type) VALUES (1, 1, 'article', 1, 'like')`,
      "SELECT setval('messages_id_seq', 100), setval('interactions_id_seq', 100)",
    ]) await query(sql);
    setTestActor(null);
  });

  it("messages privés : invisibles sauf pour les participants et l'équipe", async () => {
    const ids = async () => (await messages.getMessages({})).data.map((m) => m.id).sort();
    expect(await ids()).toEqual([2]);
    expect(await refusal(messages.getConversation(ALICE, BOB))).toBe("ActionAuthError");
    expect(await refusal(messages.getMessageById(1))).toBe("ActionAuthError");
    setTestActor("user", EVE);
    expect(await ids()).toEqual([2]);
    expect(await refusal(messages.getConversation(ALICE, BOB))).toBe("ActionAuthError");
    expect(await refusal(messages.updateMessage(2, new FormData()))).toBe("ActionAuthError");
    setTestActor("user", BOB);
    expect(await ids()).toEqual([1, 2]);
    expect((await messages.getConversation(ALICE, BOB)).data.length).toBe(1);
    setTestActor("moderator", EVE);
    expect(await ids()).toEqual([1, 2]);
  });

  it("les commentaires d'un article restent publics", async () => {
    const { data } = await messages.getMessages({ entity_type: "article", entity_id: 1, message_type: "comment" });
    expect(data.map((m) => m.content)).toEqual(["public"]);
  });

  it("un message est signé par son auteur réel", async () => {
    setTestActor("user", BOB);
    const form = new FormData();
    form.set("content", "bonjour");
    form.set("author_id", String(ALICE));
    const { id } = await messages.createMessage(form);
    const [row] = await query<{ author_id: number }>("SELECT author_id FROM messages WHERE id = $1", [id]);
    expect(row.author_id).toBe(BOB);
  });

  it("notifications : réservées à leur destinataire et à l'équipe", async () => {
    expect(await refusal(notifications.getNotifications({}))).toBe("ActionAuthError");
    setTestActor("user", EVE);
    expect(await refusal(notifications.getNotifications({}))).toBe("ActionAuthError");
    expect(await refusal(notifications.getNotifications({ user_id: ALICE }))).toBe("ActionAuthError");
    expect(await refusal(notifications.deleteNotification(1))).not.toBe("autorisé");
    setTestActor("user", ALICE);
    expect((await notifications.getNotifications({ user_id: ALICE })).data.length).toBe(1);
    setTestActor("editor", EVE);
    expect((await notifications.getNotifications({})).data.length).toBe(1);
  });

  it("interactions : publiques par contenu, privées par utilisateur", async () => {
    expect((await interactions.getEntityInteractions("article", 1)).data.length).toBe(1);
    expect(await refusal(interactions.getInteractions({}))).toBe("ActionAuthError");
    expect(await refusal(interactions.getUserInteractions(ALICE))).toBe("ActionAuthError");
    setTestActor("user", EVE);
    expect(await refusal(interactions.deleteInteraction(1))).toBe("ActionAuthError");
    const form = new FormData();
    for (const [k, v] of Object.entries({ user_id: ALICE, entity_type: "article", entity_id: 2, interaction_type: "like" })) form.set(k, String(v));
    await interactions.createInteraction(form);
    const rows = await query<{ user_id: number }>("SELECT user_id FROM interactions WHERE entity_id = 2");
    expect(rows).toEqual([{ user_id: EVE }]);
    setTestActor("user", ALICE);
    expect(await refusal(interactions.deleteInteraction(1))).toBe("autorisé");
  });

  it("utilisateurs : équipe uniquement, et jamais le mot de passe haché", async () => {
    expect(await refusal(users.getUsers({}))).toBe("ActionAuthError");
    for (const type of ["users", "user", "messages", "notifications", "interactions", "constructor"] as any[]) {
      expect(await refusal(getEntities(type))).toBe("ActionAuthError");
    }
    setTestActor("admin", ALICE);
    const lists = [(await users.getUsers({})).data, (await getEntities("users")).data, [await getUserByAuthId("alice")]];
    for (const list of lists) {
      expect(list.length).toBeGreaterThan(0);
      expect(JSON.stringify(list)).not.toContain("SECRET");
    }
  });

  it("fiche utilisateur : administrateur seulement, et jamais son propre accès", async () => {
    setTestActor("editor", EVE);
    expect(await refusal(users.getUserDetails(ALICE))).toBe("ActionAuthError");
    expect((await users.changeUserRole(BOB, "admin")).success).toBe(false);

    setTestActor("admin", ALICE);
    const details = await users.getUserDetails(ALICE);
    expect(details?.isSelf).toBe(true);
    expect(details?.counts.likes).toBe(1);
    // Le message privé d'Alice à Bob ne doit pas apparaître dans son activité
    expect(JSON.stringify(details)).not.toMatch(/SECRET|privé/);
    expect((await users.setUserActive(ALICE, false)).success).toBe(false);
    expect((await users.setUserActive(BOB, false)).success).toBe(true);
    expect((await users.getUserDetails(BOB))?.user.is_active).toBe(false);
    expect(await users.getUserDetails(999)).toBeNull();
  });

  it("getEntities : filtres publics toujours lisibles, SQL libre ignoré", async () => {
    for (const type of ["editions", "phases", "phase-groups", "sub-groups"] as const) {
      expect(await refusal(getEntities(type, { withRelations: true }))).toBe("autorisé");
    }
    expect(await refusal(getEntities("editions", { customWhere: "1/0 = 1" } as any))).toBe("autorisé");
  });

  it("tri et limite venant du navigateur : pas d'injection SQL", async () => {
    expect(await refusal(getStats({ entity: "competitions", statId: "editions", limit: "1; SELECT 1/0" as any }))).toBe("autorisé");
    expect(await refusal(getStats({ entity: "competitions", statId: "editions", limit: 5 }))).toBe("autorisé");
    expect(await refusal(getEditionFighters(1, { sort_order: "asc, (SELECT 1/0)" as any }))).toBe("autorisé");
    expect(await refusal(getRecentActivities())).toBe("ActionAuthError");
  });

  it("routes API : 401 pour un anonyme, 403 pour un autre utilisateur", async () => {
    const conversation = await import("@/app/api/messages/conversation/route");
    const profile = await import("@/app/api/users/[userId]/route");
    const request = new NextRequest("http://localhost/api/messages/conversation?user1_id=1&user2_id=2");
    const params = { params: Promise.resolve({ userId: "alice" }) };
    expect((await conversation.GET(request)).status).toBe(401);
    expect((await profile.GET(request, params)).status).toBe(401);
    setTestActor("user", EVE);
    expect((await conversation.GET(request)).status).toBe(403);
    expect((await profile.GET(request, params)).status).toBe(403);
    setTestActor("admin", EVE);
    const response = await profile.GET(request, params);
    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain("SECRET");
  });
});

describe("Nettoyage du HTML", () => {
  it("retire le code actif et garde la mise en forme", () => {
    const dirty = `<h2 style="text-align:center">T</h2><script>x()</script><img src="https://a.b/c.png" onerror="x()"><a href="javascript:x()">l</a><iframe src="https://evil.tld"></iframe><iframe src="https://www.youtube.com/embed/1"></iframe>`;
    const html = cleanHtml(dirty);
    expect(html).not.toMatch(/script|onerror|evil\.tld/);
    expect(html).toContain('<h2 style="text-align:center">T</h2>');
    expect(html).toContain('src="https://a.b/c.png"');
    expect(html).toContain("youtube.com/embed/1");
    expect(cleanHtml(null)).toBe("");
  });
});
