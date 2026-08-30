
export type TrackingMode = 'live' | 'daily';

/** Why tracking is not running, so the UI can say more than "off". */
export type TrackingIssue =
  | 'services-disabled'
  | 'permission-denied'
  | 'background-restricted'
  | 'start-failed';

export interface TrackingStatus {
  /** The mode the OS actually runs; null when nothing is tracking. */
  mode: TrackingMode | null;
  issue: TrackingIssue | null;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  shareCode: string;
  isLocationSharingEnabled: boolean;
  trackingMode: TrackingMode;
  createdAt: number;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  batteryLevel: number | null;
  lastUpdated: number;
  /**
   * Whether the owner's device could still read a position when it last
   * reported in. Absent on documents written before this was tracked, which is
   * why it is only ever trusted when it is explicitly `false`.
   */
  servicesEnabled?: boolean;
}

export interface FriendEntry {
  friendUid: string;
  createdAt: number;
  /** Private label chosen by the list owner; the friend never sees it. */
  nickname?: string | null;
}

export interface FriendRequest {
  fromUid: string;
  fromDisplayName: string;
  createdAt: number;
}

export interface FriendWithDetails {
  uid: string;
  displayName: string;
  nickname: string | null;
  email: string;
  location: LocationData | null;
  isLocationSharingEnabled: boolean;
}

export interface AuthContextType {
  user: import('firebase/auth').User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  HomeMap: undefined;
  Friends: undefined;
  Settings: undefined;
};
