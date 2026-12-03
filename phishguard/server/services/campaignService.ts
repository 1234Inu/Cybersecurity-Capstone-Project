import { getDb } from '../db/database.ts';

export interface AudienceFilter {
  department?: string;
  user_type?: string;
  user_ids?: number[];
}

export interface TargetUser {
  id: number;
  full_name: string;
  email: string;
  department: string | null;
  user_type: string | null;
}

export function resolveAudienceUsers(
  audienceType: 'all' | 'department' | 'role' | 'custom_list',
  audienceFilter: AudienceFilter | null
): TargetUser[] {
  const db = getDb();

  if (audienceType === 'all') {
    return db
      .prepare(
        `SELECT id, full_name, email, department, user_type
         FROM users WHERE role = 'learner' AND is_active = 1
         ORDER BY department, full_name`
      )
      .all() as TargetUser[];
  }

  if (audienceType === 'department' && audienceFilter?.department) {
    return db
      .prepare(
        `SELECT id, full_name, email, department, user_type
         FROM users WHERE role = 'learner' AND is_active = 1 AND department = ?
         ORDER BY full_name`
      )
      .all(audienceFilter.department) as TargetUser[];
  }

  if (audienceType === 'role' && audienceFilter?.user_type) {
    return db
      .prepare(
        `SELECT id, full_name, email, department, user_type
         FROM users WHERE role = 'learner' AND is_active = 1 AND user_type = ?
         ORDER BY department, full_name`
      )
      .all(audienceFilter.user_type) as TargetUser[];
  }

  if (
    audienceType === 'custom_list' &&
    Array.isArray(audienceFilter?.user_ids) &&
    audienceFilter.user_ids.length > 0
  ) {
    const cleanIds = audienceFilter.user_ids.filter(
      (id) => Number.isInteger(id) && id > 0
    );
    if (cleanIds.length === 0) return [];
    const placeholders = cleanIds.map(() => '?').join(',');
    return db
      .prepare(
        `SELECT id, full_name, email, department, user_type
         FROM users WHERE role = 'learner' AND is_active = 1 AND id IN (${placeholders})
         ORDER BY full_name`
      )
      .all(...cleanIds) as TargetUser[];
  }

  return [];
}

export function launchCampaignSimulation(campaignId: number): {
  deliveredCount: number;
} {
  const db = getDb();

  const campaign = db
    .prepare(`SELECT * FROM campaigns WHERE id = ?`)
    .get(campaignId) as
    | {
        id: number;
        audience_type: 'all' | 'department' | 'role' | 'custom_list';
        audience_filter: string | null;
        status: string;
      }
    | undefined;

  if (!campaign) {
    throw new Error('Campaign not found');
  }

  if (campaign.status === 'active' || campaign.status === 'completed') {
    throw new Error('Campaign has already been launched');
  }

  let parsedFilter: AudienceFilter | null = null;
  if (campaign.audience_filter) {
    try {
      parsedFilter = JSON.parse(campaign.audience_filter);
    } catch {
      parsedFilter = null;
    }
  }

  const targetUsers = resolveAudienceUsers(campaign.audience_type, parsedFilter);
  if (targetUsers.length === 0) {
    throw new Error('No active learners matched the selected audience filter');
  }

  const nowIso = new Date().toISOString();

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE campaigns
       SET status = 'active', started_at = ?
       WHERE id = ?`
    ).run(nowIso, campaignId);

    const insertRecipient = db.prepare(
      `INSERT OR IGNORE INTO campaign_recipients
       (campaign_id, user_id, delivery_status, delivered_at, current_state, created_at)
       VALUES (?, ?, 'delivered', ?, 'delivered', ?)`
    );

    const getRecipient = db.prepare(
      `SELECT id FROM campaign_recipients WHERE campaign_id = ? AND user_id = ?`
    );

    const insertEvent = db.prepare(
      `INSERT INTO interaction_events (recipient_id, event_type, event_time, metadata)
       VALUES (?, 'email_delivered', ?, ?)`
    );

    let count = 0;
    for (const user of targetUsers) {
      const info = insertRecipient.run(campaignId, user.id, nowIso, nowIso);
      if (info.changes > 0) {
        const row = getRecipient.get(campaignId, user.id) as { id: number };
        insertEvent.run(
          row.id,
          nowIso,
          JSON.stringify({ simulated: true, channel: 'in_app_inbox' })
        );
        count++;
      }
    }
    return count;
  });

  const deliveredCount = tx();
  return { deliveredCount };
}
