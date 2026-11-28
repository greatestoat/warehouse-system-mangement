export type Role = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN'

export type User = {
  id: number
  username: string
  role: Role
  is_active: boolean
  date_joined?: string
}

export type AuthResponse = {
  access: string
  refresh: string
  user: User
}

export type Pallet = {
  id: number
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  location: number | null
  location_code: string | null
  loaded_at: string
  unloaded_at: string | null
  is_active: boolean
}

export type WarehouseLocation = {
  location_code: string
  location_type: 'TRANSFER' | 'STORAGE'
  is_occupied: boolean
  pallet: Pallet | null
}

export type WarehouseMapData = {
  total_locations: number
  storage_locations: number
  transfer_location: string
  occupied_count: number
  free_count: number
  occupancy_percentage: number
  locations: WarehouseLocation[]
}

export type LoadPalletPayload = {
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  destination: string
}

export type ShuttleStatus = {
  shuttle_identifier: string
  status: string
  battery_percentage: number
}

export type OccupancyHistoryPoint = {
  date: string
  occupied_count: number
  free_count: number
  occupancy_percentage: number
}

export type DashboardSummary = {
  total_storage_locations: number
  occupied_count: number
  free_count: number
  occupancy_percentage: number
  pallets: Pallet[]
  snapshot_note: string
}

export type DashboardHistory = {
  start_date: string
  end_date: string
  current_occupied_count: number
  current_free_count: number
  current_occupancy_percentage: number
  history: OccupancyHistoryPoint[]
  snapshot_definition: string
}

export type ApiErrorBody = {
  detail?: string | string[]
  errors?: Record<string, string[] | string>
}
