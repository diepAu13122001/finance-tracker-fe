export interface FamilyMember {
  userId: string;
  displayName: string;
  email: string;
  role: "OWNER" | "MEMBER";
  joinedAt: string;
  me: boolean;
}

export interface Family {
  id: string;
  name: string;
  /** Chỉ chủ nhà thấy */
  inviteCode: string | null;
  myRole: "OWNER" | "MEMBER";
  maxMembers: number;
  ownerPremiumActive: boolean;
  members: FamilyMember[];
}
