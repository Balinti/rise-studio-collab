// Subscription limits and plan definitions

export interface PlanLimits {
  maxActiveProjects: number;
  maxReviewLinksPerMonth: number;
  maxStorageBytes: number;
  showBranding: boolean;
}

export const FREE_PLAN: PlanLimits = {
  maxActiveProjects: 1,
  maxReviewLinksPerMonth: 2,
  maxStorageBytes: 2 * 1024 * 1024 * 1024, // 2GB
  showBranding: true,
};

export const CREATOR_PLAN: PlanLimits = {
  maxActiveProjects: Infinity,
  maxReviewLinksPerMonth: Infinity,
  maxStorageBytes: 50 * 1024 * 1024 * 1024, // 50GB
  showBranding: false,
};

export function getPlanLimits(subscription?: { status?: string; price_id?: string }): PlanLimits {
  if (!subscription || subscription.status !== 'active') {
    return FREE_PLAN;
  }

  // Check if it's a creator plan (any active subscription)
  if (subscription.price_id) {
    return CREATOR_PLAN;
  }

  return FREE_PLAN;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function canCreateProject(
  activeProjectCount: number,
  limits: PlanLimits
): { allowed: boolean; reason?: string } {
  if (activeProjectCount >= limits.maxActiveProjects) {
    return {
      allowed: false,
      reason: `Free plan limited to ${limits.maxActiveProjects} active project. Upgrade to create more.`,
    };
  }
  return { allowed: true };
}

export function canCreateReviewLink(
  reviewLinksThisMonth: number,
  limits: PlanLimits
): { allowed: boolean; reason?: string } {
  if (reviewLinksThisMonth >= limits.maxReviewLinksPerMonth) {
    return {
      allowed: false,
      reason: `Free plan limited to ${limits.maxReviewLinksPerMonth} review links per month. Upgrade for unlimited.`,
    };
  }
  return { allowed: true };
}

export function canUpload(
  currentStorageBytes: number,
  fileSizeBytes: number,
  limits: PlanLimits
): { allowed: boolean; reason?: string } {
  if (currentStorageBytes + fileSizeBytes > limits.maxStorageBytes) {
    return {
      allowed: false,
      reason: `Storage limit of ${formatBytes(limits.maxStorageBytes)} reached. Upgrade for more storage.`,
    };
  }
  return { allowed: true };
}
