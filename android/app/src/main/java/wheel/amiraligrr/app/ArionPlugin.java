package wheel.amiraligrr.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;

import androidx.annotation.NonNull;

import com.amiraligrr.arion.ARION;
import com.amiraligrr.arion.ARIONIdentity;
import com.amiraligrr.arion.ArionAchievement;
import com.amiraligrr.arion.ArionAd;
import com.amiraligrr.arion.ArionCallback;
import com.amiraligrr.arion.ArionException;
import com.amiraligrr.arion.ArionLeaderboardEntry;
import com.amiraligrr.arion.ArionPointEntry;
import com.amiraligrr.arion.ArionPointsSummary;
import com.amiraligrr.arion.ArionSupportAttachment;
import com.amiraligrr.arion.ArionSupportAttachmentInput;
import com.amiraligrr.arion.ArionSupportMessage;
import com.amiraligrr.arion.ArionSupportTicket;
import com.amiraligrr.arion.ArionSupportTicketDetail;
import com.amiraligrr.arion.ArionUser;
import com.amiraligrr.arion.branding.ArionBranding;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import kotlin.Unit;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Capacitor bridge for the official ARION Android SDK: identity (OAuth + PKCE via the
 * system browser), analytics, dynamic records, remote config, cloud sync, achievements,
 * points, leaderboards, support and sharing. All failures are returned to JS as rejected
 * promises; the app keeps working offline and without an ARION account.
 */
@CapacitorPlugin(name = "Arion")
public class ArionPlugin extends Plugin {

    private final Map<String, ArionAd> loadedAds = new ConcurrentHashMap<>();

    private final ARIONIdentity.AuthListener authListener = new ARIONIdentity.AuthListener() {
        @Override
        public void onAuthStateChanged(ArionUser user) {
            if (user == null) {
                notifyListeners("authChanged", new JSObject());
            } else {
                notifyListeners("authChanged", userToJs(user));
            }
        }
    };

    @Override
    public void load() {
        ARIONIdentity.addAuthListener(authListener);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("initialized", ARION.isInitialized());
        result.put("connected", ARION.isConnected());
        result.put("installationId", ARION.installationId());
        result.put("appId", ARION.appId() == null ? JSONObject.NULL : ARION.appId());
        boolean signedIn = ARIONIdentity.isSignedIn();
        result.put("signedIn", signedIn);
        ArionUser user = signedIn ? ARIONIdentity.currentUser() : null;
        result.put("user", user == null ? JSONObject.NULL : userToJs(user));
        JSObject modules = new JSObject();
        for (Map.Entry<String, Boolean> entry : ARION.modules().entrySet()) {
            modules.put(entry.getKey(), Boolean.TRUE.equals(entry.getValue()));
        }
        result.put("modules", modules);
        JSObject branding = new JSObject();
        branding.put("poweredBy", ArionBranding.POWERED_BY);
        branding.put("fullAttribution", ArionBranding.FULL_ATTRIBUTION);
        branding.put("fullName", ArionBranding.FULL_NAME);
        branding.put("expanded", ArionBranding.EXPANDED);
        result.put("branding", branding);
        call.resolve(result);
    }

    @PluginMethod
    public void track(PluginCall call) {
        String name = call.getString("name");
        if (name == null || name.trim().isEmpty()) {
            call.reject("Event name is required", "validation_error");
            return;
        }
        JSObject properties = call.getObject("properties");
        ARION.track(name, properties == null ? null : toMap(properties));
        call.resolve();
    }

    @PluginMethod
    public void record(PluginCall call) {
        String schema = call.getString("schema");
        JSObject data = call.getObject("data");
        if (schema == null || schema.trim().isEmpty() || data == null) {
            call.reject("schema and data are required", "validation_error");
            return;
        }
        ARION.record(schema, toMap(data), new ArionCallback<Long>() {
            @Override
            public void onSuccess(Long value) {
                JSObject result = new JSObject();
                result.put("id", value == null ? -1L : value);
                call.resolve(result);
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void flush(PluginCall call) {
        ARION.flush();
        call.resolve();
    }

    @PluginMethod
    public void refreshConfig(PluginCall call) {
        ARION.getConfig().refresh(new ArionCallback<Unit>() {
            @Override
            public void onSuccess(Unit value) {
                call.resolve();
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void getConfigBool(PluginCall call) {
        String key = call.getString("key");
        if (key == null || key.trim().isEmpty()) {
            call.reject("key is required", "validation_error");
            return;
        }
        boolean fallback = Boolean.TRUE.equals(call.getBoolean("defaultValue", false));
        boolean value = ARION.getConfig().getBool(key, fallback);
        JSObject result = new JSObject();
        result.put("value", value);
        call.resolve(result);
    }

    @PluginMethod
    public void getConfigString(PluginCall call) {
        String key = call.getString("key");
        if (key == null || key.trim().isEmpty()) {
            call.reject("key is required", "validation_error");
            return;
        }
        String fallback = call.getString("defaultValue", "");
        String value = ARION.getConfig().getString(key, fallback == null ? "" : fallback);
        JSObject result = new JSObject();
        result.put("value", value);
        call.resolve(result);
    }

    @PluginMethod
    public void loadAds(PluginCall call) {
        String placement = call.getString("placement", "home_native");
        if (placement == null || placement.trim().isEmpty()) {
            call.reject("placement is required", "validation_error");
            return;
        }
        final String key = placement.trim();
        ARION.getAds().load(key, new ArionCallback<List<ArionAd>>() {
            @Override
            public void onSuccess(List<ArionAd> ads) {
                loadedAds.clear();
                JSArray array = new JSArray();
                if (ads != null) {
                    for (ArionAd ad : ads) {
                        loadedAds.put(adKey(ad.getPlacement(), ad.getCampaignId()), ad);
                        JSObject obj = new JSObject();
                        obj.put("campaignId", ad.getCampaignId());
                        obj.put("placement", ad.getPlacement());
                        obj.put("title", ad.getTitle());
                        obj.put("description", ad.getDescription() == null ? JSONObject.NULL : ad.getDescription());
                        obj.put("imageUrl", ad.getImageUrl() == null ? JSONObject.NULL : ad.getImageUrl());
                        obj.put("url", ad.openUrl() == null ? JSONObject.NULL : ad.openUrl());
                        array.put(obj);
                    }
                }
                JSObject result = new JSObject();
                result.put("items", array);
                call.resolve(result);
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void recordAdImpression(PluginCall call) {
        Integer campaignId = call.getInt("campaignId");
        String placement = call.getString("placement", "home_native");
        ArionAd ad = campaignId == null || placement == null ? null : loadedAds.get(adKey(placement, campaignId));
        if (ad == null) {
            call.reject("Ad is not loaded", "ad_not_loaded");
            return;
        }
        ad.recordImpression(new ArionCallback<Integer>() {
            @Override
            public void onSuccess(Integer value) {
                JSObject result = new JSObject();
                result.put("id", value == null ? 0 : value);
                call.resolve(result);
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void recordAdClick(PluginCall call) {
        Integer campaignId = call.getInt("campaignId");
        String placement = call.getString("placement", "home_native");
        ArionAd ad = campaignId == null || placement == null ? null : loadedAds.get(adKey(placement, campaignId));
        if (ad == null) {
            call.reject("Ad is not loaded", "ad_not_loaded");
            return;
        }
        ad.recordClick(new ArionCallback<Integer>() {
            @Override
            public void onSuccess(Integer value) {
                JSObject result = new JSObject();
                result.put("id", value == null ? 0 : value);
                call.resolve(result);
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    private static String adKey(String placement, int campaignId) {
        return placement + ":" + campaignId;
    }

    @PluginMethod
    public void login(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is not available", "activity_unavailable");
            return;
        }
        ARIONIdentity.loginWithLauncher(activity, (act, url) -> {
            Intent intent = new Intent(act, ArionOAuthActivity.class);
            intent.putExtra(ArionOAuthActivity.EXTRA_URL, url);
            act.startActivity(intent);
            return true;
        }, new ArionCallback<ArionUser>() {
            @Override
            public void onSuccess(ArionUser user) {
                JSObject result = userToJs(user);
                notifyListeners("authChanged", result);
                call.resolve(result);
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void logout(PluginCall call) {
        ARIONIdentity.logout(new ArionCallback<Unit>() {
            @Override
            public void onSuccess(Unit value) {
                notifyListeners("authChanged", new JSObject());
                call.resolve();
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void refreshUser(PluginCall call) {
        ARIONIdentity.refresh(new ArionCallback<ArionUser>() {
            @Override
            public void onSuccess(ArionUser user) {
                JSObject result = userToJs(user);
                notifyListeners("authChanged", result);
                call.resolve(result);
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void getAchievements(PluginCall call) {
        ARIONIdentity.getAchievements(new ArionCallback<List<ArionAchievement>>() {
            @Override
            public void onSuccess(List<ArionAchievement> items) {
                JSObject result = new JSObject();
                result.put("items", achievementsToJs(items));
                call.resolve(result);
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void setFeaturedAchievements(PluginCall call) {
        JSArray idsArray = call.getArray("ids");
        List<Integer> ids = new ArrayList<>();
        if (idsArray != null) {
            for (int i = 0; i < idsArray.length(); i++) {
                Integer id = idsArray.optInt(i, -1);
                if (id != null && id > 0) ids.add(id);
            }
        }
        ARIONIdentity.setFeaturedAchievements(ids, new ArionCallback<List<ArionAchievement>>() {
            @Override
            public void onSuccess(List<ArionAchievement> items) {
                JSObject result = new JSObject();
                result.put("items", achievementsToJs(items));
                call.resolve(result);
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void getPoints(PluginCall call) {
        ARIONIdentity.getPoints(new ArionCallback<ArionPointsSummary>() {
            @Override
            public void onSuccess(ArionPointsSummary summary) {
                call.resolve(pointsToJs(summary));
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void getLeaderboard(PluginCall call) {
        String period = call.getString("period", "global");
        if (period == null || period.isEmpty()) period = "global";
        String appId = call.getString("appId");
        ARIONIdentity.getLeaderboard(period, appId, new ArionCallback<List<ArionLeaderboardEntry>>() {
            @Override
            public void onSuccess(List<ArionLeaderboardEntry> items) {
                JSArray array = new JSArray();
                if (items != null) {
                    for (ArionLeaderboardEntry entry : items) array.put(leaderboardEntryToJs(entry));
                }
                JSObject result = new JSObject();
                result.put("items", array);
                call.resolve(result);
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void getSupportTickets(PluginCall call) {
        ARIONIdentity.getSupportTickets(new ArionCallback<List<ArionSupportTicket>>() {
            @Override
            public void onSuccess(List<ArionSupportTicket> items) {
                JSArray array = new JSArray();
                if (items != null) {
                    for (ArionSupportTicket ticket : items) array.put(ticketToJs(ticket));
                }
                JSObject result = new JSObject();
                result.put("items", array);
                call.resolve(result);
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void getSupportTicket(PluginCall call) {
        Integer id = call.getInt("id");
        if (id == null || id <= 0) {
            call.reject("Ticket id is required", "validation_error");
            return;
        }
        ARIONIdentity.getSupportTicket(id, new ArionCallback<ArionSupportTicketDetail>() {
            @Override
            public void onSuccess(ArionSupportTicketDetail detail) {
                call.resolve(ticketDetailToJs(detail));
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void submitSupportTicket(PluginCall call) {
        String subject = call.getString("subject");
        String description = call.getString("description");
        String priority = call.getString("priority", "normal");
        if (subject == null || description == null || priority == null) {
            call.reject("subject and description are required", "validation_error");
            return;
        }
        List<ArionSupportAttachmentInput> attachments = parseAttachments(call.getArray("attachments"));
        ARIONIdentity.submitSupportTicket(subject, description, priority, attachments, new ArionCallback<ArionSupportTicket>() {
            @Override
            public void onSuccess(ArionSupportTicket ticket) {
                call.resolve(ticketToJs(ticket));
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void replySupportTicket(PluginCall call) {
        Integer id = call.getInt("id");
        String body = call.getString("body", "");
        if (id == null || id <= 0 || body == null) {
            call.reject("Ticket id is required", "validation_error");
            return;
        }
        List<ArionSupportAttachmentInput> attachments = parseAttachments(call.getArray("attachments"));
        ARIONIdentity.replySupportTicket(id, body, attachments, new ArionCallback<ArionSupportTicketDetail>() {
            @Override
            public void onSuccess(ArionSupportTicketDetail detail) {
                call.resolve(ticketDetailToJs(detail));
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void syncCloud(PluginCall call) {
        String payload = call.getString("payload");
        if (payload == null || payload.isEmpty()) {
            call.reject("payload is required", "validation_error");
            return;
        }
        ARIONIdentity.syncCloud(payload, new ArionCallback<String>() {
            @Override
            public void onSuccess(String data) {
                JSObject result = new JSObject();
                result.put("data", data);
                call.resolve(result);
            }

            @Override
            public void onError(@NonNull ArionException error) {
                call.reject(error.getMessage(), error.getCode());
            }
        });
    }

    @PluginMethod
    public void share(PluginCall call) {
        String text = call.getString("text");
        String title = call.getString("title", "");
        if (text == null || text.isEmpty()) {
            call.reject("text is required", "validation_error");
            return;
        }
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is not available", "activity_unavailable");
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("text/plain");
                send.putExtra(Intent.EXTRA_TEXT, text);
                if (title != null && !title.isEmpty()) send.putExtra(Intent.EXTRA_SUBJECT, title);
                activity.startActivity(Intent.createChooser(send, title));
                call.resolve();
            } catch (Throwable error) {
                call.reject(error.getMessage(), "share_failed");
            }
        });
    }

    /** Open an external http(s) URL in the system browser (used for ARION portal and owner console links). */
    @PluginMethod
    public void openUrl(PluginCall call) {
        String raw = call.getString("url");
        if (raw == null || raw.trim().isEmpty()) {
            call.reject("url is required", "validation_error");
            return;
        }
        String trimmed = raw.trim();
        Uri uri = Uri.parse(trimmed);
        String scheme = uri.getScheme();
        if (scheme == null || !(scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))) {
            call.reject("Only http and https URLs are allowed", "invalid_url");
            return;
        }
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is not available", "activity_unavailable");
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                activity.startActivity(intent);
                call.resolve();
            } catch (Throwable error) {
                call.reject(error.getMessage(), "open_url_failed");
            }
        });
    }

    // ───────────────────────────── Conversion helpers ─────────────────────────────

    private static List<ArionSupportAttachmentInput> parseAttachments(JSArray array) {
        List<ArionSupportAttachmentInput> list = new ArrayList<>();
        if (array == null) return list;
        for (int i = 0; i < array.length(); i++) {
            JSONObject obj = array.optJSONObject(i);
            if (obj == null) continue;
            String filename = obj.optString("filename", "");
            String dataBase64 = obj.optString("dataBase64", "");
            if (!filename.isEmpty() && !dataBase64.isEmpty()) {
                list.add(new ArionSupportAttachmentInput(filename, dataBase64));
            }
        }
        return list;
    }

    private static JSObject userToJs(ArionUser user) {
        JSObject obj = new JSObject();
        obj.put("subject", user.getSubject());
        obj.put("userId", user.getUserId() == null ? JSONObject.NULL : user.getUserId());
        obj.put("username", user.getUsername() == null ? JSONObject.NULL : user.getUsername());
        obj.put("displayName", user.getDisplayName() == null ? JSONObject.NULL : user.getDisplayName());
        obj.put("firstName", user.getFirstName() == null ? JSONObject.NULL : user.getFirstName());
        obj.put("lastName", user.getLastName() == null ? JSONObject.NULL : user.getLastName());
        obj.put("pictureUrl", user.getPictureUrl() == null ? JSONObject.NULL : user.getPictureUrl());
        obj.put("city", user.getCity() == null ? JSONObject.NULL : user.getCity());
        obj.put("phoneNumber", user.getPhoneNumber() == null ? JSONObject.NULL : user.getPhoneNumber());
        obj.put("phoneVerified", user.getPhoneVerified());
        obj.put("role", user.getRole());
        obj.put("isAdmin", user.isAdmin());
        return obj;
    }

    private static JSArray achievementsToJs(List<ArionAchievement> items) {
        JSArray array = new JSArray();
        if (items == null) return array;
        for (ArionAchievement item : items) {
            JSObject obj = new JSObject();
            obj.put("id", item.getId());
            obj.put("code", item.getCode());
            obj.put("name", item.getName());
            obj.put("description", item.getDescription());
            obj.put("icon", item.getIcon() == null ? JSONObject.NULL : item.getIcon());
            obj.put("points", item.getPoints());
            obj.put("scope", item.getScope() == null ? JSONObject.NULL : item.getScope());
            obj.put("appId", item.getAppId() == null ? JSONObject.NULL : item.getAppId());
            obj.put("appName", item.getAppName() == null ? JSONObject.NULL : item.getAppName());
            obj.put("unlocked", item.getUnlocked());
            obj.put("unlockedAt", item.getUnlockedAt() == null ? JSONObject.NULL : item.getUnlockedAt());
            obj.put("progressCurrent", item.getProgressCurrent());
            obj.put("progressTarget", item.getProgressTarget());
            obj.put("featured", item.getFeatured());
            obj.put("featuredPosition", item.getFeaturedPosition() == null ? JSONObject.NULL : item.getFeaturedPosition());
            array.put(obj);
        }
        return array;
    }

    private static JSObject pointsToJs(ArionPointsSummary summary) {
        JSObject obj = new JSObject();
        obj.put("balance", summary.getBalance());
        obj.put("lifetimeEarned", summary.getLifetimeEarned());
        JSArray history = new JSArray();
        if (summary.getHistory() != null) {
            for (ArionPointEntry entry : summary.getHistory()) {
                JSObject item = new JSObject();
                item.put("id", entry.getId());
                item.put("points", entry.getPoints());
                item.put("reason", entry.getReason());
                item.put("sourceType", entry.getSourceType());
                item.put("appId", entry.getAppId() == null ? JSONObject.NULL : entry.getAppId());
                item.put("appName", entry.getAppName() == null ? JSONObject.NULL : entry.getAppName());
                item.put("createdAt", entry.getCreatedAt() == null ? JSONObject.NULL : entry.getCreatedAt());
                history.put(item);
            }
        }
        obj.put("history", history);
        return obj;
    }

    private static JSObject leaderboardEntryToJs(ArionLeaderboardEntry entry) {
        JSObject obj = new JSObject();
        obj.put("rank", entry.getRank());
        obj.put("userId", entry.getUserId());
        obj.put("displayName", entry.getDisplayName());
        obj.put("username", entry.getUsername() == null ? JSONObject.NULL : entry.getUsername());
        obj.put("avatarUrl", entry.getAvatarUrl() == null ? JSONObject.NULL : entry.getAvatarUrl());
        obj.put("points", entry.getPoints());
        return obj;
    }

    private static JSObject ticketToJs(ArionSupportTicket ticket) {
        JSObject obj = new JSObject();
        obj.put("id", ticket.getId());
        obj.put("ticketNo", ticket.getTicketNo());
        obj.put("subject", ticket.getSubject());
        obj.put("status", ticket.getStatus());
        obj.put("priority", ticket.getPriority());
        obj.put("createdAt", ticket.getCreatedAt() == null ? JSONObject.NULL : ticket.getCreatedAt());
        obj.put("messagesCount", ticket.getMessagesCount());
        return obj;
    }

    private static JSObject attachmentToJs(ArionSupportAttachment attachment) {
        JSObject obj = new JSObject();
        obj.put("id", attachment.getId());
        obj.put("originalName", attachment.getOriginalName());
        obj.put("mime", attachment.getMime());
        obj.put("sizeBytes", attachment.getSizeBytes());
        obj.put("isImage", attachment.isImage());
        obj.put("url", attachment.getUrl() == null ? JSONObject.NULL : attachment.getUrl());
        obj.put("createdAt", attachment.getCreatedAt() == null ? JSONObject.NULL : attachment.getCreatedAt());
        return obj;
    }

    private static JSObject messageToJs(ArionSupportMessage message) {
        JSObject obj = new JSObject();
        obj.put("id", message.getId());
        obj.put("senderType", message.getSenderType());
        obj.put("senderName", message.getSenderName());
        obj.put("body", message.getBody() == null ? JSONObject.NULL : message.getBody());
        obj.put("createdAt", message.getCreatedAt() == null ? JSONObject.NULL : message.getCreatedAt());
        JSArray attachments = new JSArray();
        if (message.getAttachments() != null) {
            for (ArionSupportAttachment attachment : message.getAttachments()) {
                attachments.put(attachmentToJs(attachment));
            }
        }
        obj.put("attachments", attachments);
        return obj;
    }

    private static JSObject ticketDetailToJs(ArionSupportTicketDetail detail) {
        JSObject obj = new JSObject();
        obj.put("id", detail.getId());
        obj.put("ticketNo", detail.getTicketNo());
        obj.put("subject", detail.getSubject());
        obj.put("description", detail.getDescription() == null ? JSONObject.NULL : detail.getDescription());
        obj.put("status", detail.getStatus());
        obj.put("priority", detail.getPriority());
        obj.put("createdAt", detail.getCreatedAt() == null ? JSONObject.NULL : detail.getCreatedAt());
        obj.put("updatedAt", detail.getUpdatedAt() == null ? JSONObject.NULL : detail.getUpdatedAt());
        obj.put("closedAt", detail.getClosedAt() == null ? JSONObject.NULL : detail.getClosedAt());
        JSArray messages = new JSArray();
        if (detail.getMessages() != null) {
            for (ArionSupportMessage message : detail.getMessages()) {
                messages.put(messageToJs(message));
            }
        }
        obj.put("messages", messages);
        return obj;
    }

    private static Map<String, Object> toMap(JSONObject object) {
        Map<String, Object> map = new HashMap<>();
        Iterator<String> keys = object.keys();
        while (keys.hasNext()) {
            String key = keys.next();
            map.put(key, fromJsonValue(object.opt(key)));
        }
        return map;
    }

    private static Object fromJsonValue(Object value) {
        if (value == null || value == JSONObject.NULL) return null;
        if (value instanceof JSONObject) return toMap((JSONObject) value);
        if (value instanceof JSONArray) {
            List<Object> list = new ArrayList<>();
            JSONArray array = (JSONArray) value;
            for (int i = 0; i < array.length(); i++) {
                list.add(fromJsonValue(array.opt(i)));
            }
            return list;
        }
        return value;
    }
}
