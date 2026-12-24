package com.looperzone.money;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.Build;
import java.time.*;
import org.json.*;

/** Items with "at" ring once (tasks, evening check, timer goal). Items with "time" and "days" repeat (habits). */
public class Reminder extends BroadcastReceiver {
  private static final String RING = "com.looperzone.money.RING", CHANNEL = "reminders";

  private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("reminders", Context.MODE_PRIVATE); }
  private static JSONArray load(Context c) {
    try { return new JSONArray(prefs(c).getString("list", "[]")); } catch (JSONException e) { return new JSONArray(); }
  }

  static synchronized void store(Context c, String json) {
    JSONArray old = load(c);
    for (int i = 0; i < old.length(); i++) {
      JSONObject h = old.optJSONObject(i);
      if (h != null) c.getSystemService(AlarmManager.class).cancel(intent(c, h.optString("id")));
    }
    prefs(c).edit().putString("list", json).commit();
    scheduleAll(c);
  }

  private static PendingIntent intent(Context c, String id) {
    Intent i = new Intent(c, Reminder.class).setAction(RING).setData(Uri.parse("item:" + id));
    return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  private static void scheduleAll(Context c) {
    JSONArray a = load(c);
    for (int i = 0; i < a.length(); i++) {
      try { schedule(c, a.getJSONObject(i)); } catch (Exception ignored) { }
    }
  }

  private static void schedule(Context c, JSONObject h) throws JSONException {
    if (h.has("at")) {
      if (h.getLong("at") > System.currentTimeMillis()) alarm(c, h.getString("id"), h.getLong("at"));
      return;
    }
    LocalTime time = LocalTime.parse(h.getString("time"));
    JSONArray days = h.getJSONArray("days");
    ZonedDateTime now = ZonedDateTime.now();
    for (int n = 0; n <= 7; n++) {
      ZonedDateTime at = now.toLocalDate().plusDays(n).atTime(time).atZone(now.getZone());
      if (!at.isAfter(now) || !hasDay(days, at.getDayOfWeek().getValue() % 7)) continue;
      alarm(c, h.getString("id"), at.toInstant().toEpochMilli());
      return;
    }
  }

  private static void alarm(Context c, String id, long ms) {
    AlarmManager m = c.getSystemService(AlarmManager.class);
    PendingIntent p = intent(c, id);
    if (Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms()) m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, p);
    else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, p);
  }

  private static boolean hasDay(JSONArray days, int d) {
    for (int i = 0; i < days.length(); i++) if (days.optInt(i, -1) == d) return true;
    return false;
  }

  @Override public void onReceive(Context c, Intent in) {
    if (!RING.equals(in.getAction())) { scheduleAll(c); return; }
    String id = in.getData() == null ? "" : in.getData().getSchemeSpecificPart();
    JSONArray a = load(c);
    for (int i = 0; i < a.length(); i++) {
      JSONObject h = a.optJSONObject(i);
      if (h == null || !id.equals(h.optString("id"))) continue;
      if (!LocalDate.now().toString().equals(h.optString("done"))) show(c, h);
      try { schedule(c, h); } catch (Exception ignored) { }
    }
  }

  private static void show(Context c, JSONObject h) {
    NotificationManager m = c.getSystemService(NotificationManager.class);
    m.createNotificationChannel(new NotificationChannel(CHANNEL, "Reminders", NotificationManager.IMPORTANCE_HIGH));
    PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
    m.notify(h.optString("id").hashCode(), new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_note).setColor(0xFF0C0C0D)
        .setContentTitle(h.optString("name")).setContentText(h.optString("text")).setContentIntent(open).setAutoCancel(true).build());
  }
}
