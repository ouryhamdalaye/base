export interface LoginPayload {
  email: string
  password: string
}

export interface SignUpPayload {
  email: string
  password: string
  name: string
  firstname: string
}

export interface PasswordPayload {
  currentPassword: string
  newPassword: string
}
