export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  fullName: string;
}

export interface StoredPinRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

export interface AuthUserSummary {
  id: string;
  email: string | null;
  fullName: string | null;
}
