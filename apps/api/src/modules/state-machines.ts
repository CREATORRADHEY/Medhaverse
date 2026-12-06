export type OrgStatus = 'unverified' | 'pending' | 'needs_changes' | 'verified' | 'suspended';
export type LotStatus = 'draft' | 'submitted' | 'needs_changes' | 'published' | 'reserved' | 'closed' | 'cancelled';
export type InquiryStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';
export type OrderStatus = 'pending_checks' | 'ready_for_pickup' | 'in_transit' | 'delivered' | 'closed' | 'disputed' | 'cancelled';
export type EprStatus = 'possibly_applicable' | 'needs_expert_review' | 'confirmed_applicable' | 'not_applicable';

export const ORG_TRANSITIONS: Record<OrgStatus, OrgStatus[]> = {
  unverified: ['pending', 'verified', 'suspended'],
  pending: ['verified', 'needs_changes', 'suspended'],
  needs_changes: ['pending', 'verified', 'suspended'],
  verified: ['suspended', 'needs_changes'],
  suspended: ['pending', 'verified'],
};

export const LOT_TRANSITIONS: Record<LotStatus, LotStatus[]> = {
  draft: ['submitted', 'cancelled'],
  submitted: ['published', 'needs_changes', 'cancelled'],
  needs_changes: ['submitted', 'cancelled'],
  published: ['reserved', 'closed', 'cancelled'],
  reserved: ['published', 'closed', 'cancelled'],
  closed: [],
  cancelled: [],
};

export const ORDER_TRANSITIONS: Record<
  string,
  { from: OrderStatus[]; to: OrderStatus; party: 'reviewer' | 'seller' | 'buyer' | 'seller_or_buyer' }
> = {
  checks_approved: { from: ['pending_checks'], to: 'ready_for_pickup', party: 'reviewer' },
  picked_up: { from: ['ready_for_pickup'], to: 'in_transit', party: 'seller' },
  delivered: { from: ['in_transit'], to: 'delivered', party: 'seller' },
  accepted: { from: ['delivered'], to: 'closed', party: 'buyer' },
  disputed: { from: ['delivered', 'in_transit'], to: 'disputed', party: 'buyer' },
  dispute_resolved_accepted: { from: ['disputed'], to: 'closed', party: 'reviewer' },
  dispute_resolved_cancelled: { from: ['disputed'], to: 'cancelled', party: 'reviewer' },
  cancelled: { from: ['pending_checks', 'ready_for_pickup'], to: 'cancelled', party: 'seller_or_buyer' },
};

export function getLotPermittedActions(status: LotStatus, isSellerActor: boolean, isReviewer: boolean): string[] {
  const actions: string[] = [];
  if (isSellerActor) {
    if (status === 'draft' || status === 'needs_changes') {
      actions.push('edit', 'submit', 'cancel');
    } else if (status === 'submitted' || status === 'published') {
      actions.push('cancel');
    }
  }
  if (isReviewer && status === 'submitted') {
    actions.push('review_publish', 'review_needs_changes');
  }
  return actions;
}

export function getOrderPermittedActions(
  status: OrderStatus,
  viewerRole: 'seller' | 'buyer' | 'reviewer' | 'other'
): string[] {
  const actions: string[] = [];
  if (viewerRole === 'reviewer') {
    if (status === 'pending_checks') actions.push('checks_approved');
    if (status === 'disputed') actions.push('dispute_resolved_accepted', 'dispute_resolved_cancelled');
  }
  if (viewerRole === 'seller') {
    if (status === 'ready_for_pickup') actions.push('picked_up', 'cancel');
    if (status === 'pending_checks') actions.push('cancel');
    if (status === 'in_transit') actions.push('delivered');
  }
  if (viewerRole === 'buyer') {
    if (status === 'pending_checks' || status === 'ready_for_pickup') actions.push('cancel');
    if (status === 'in_transit') actions.push('disputed');
    if (status === 'delivered') actions.push('accepted', 'disputed');
  }
  return actions;
}
