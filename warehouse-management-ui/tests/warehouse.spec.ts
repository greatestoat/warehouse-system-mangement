import { expect, test } from '@playwright/test'

const required = (name: string) => {
  const value = process.env[name]
  if (!value) throw new Error(`Set ${name} before running the end-to-end suite.`)
  return value
}

const credentials = {
  admin: { username: required('EVAL_ADMIN_USERNAME'), password: required('EVAL_ADMIN_PASSWORD') },
  auditor: { username: required('EVAL_AUDITOR_USERNAME'), password: required('EVAL_AUDITOR_PASSWORD') },
  technician: { username: required('EVAL_TECHNICIAN_USERNAME'), password: required('EVAL_TECHNICIAN_PASSWORD') },
}

async function login(page: import('@playwright/test').Page, user: { username: string; password: string }) {
  await page.goto('/login')
  await page.getByLabel('Username').fill(user.username)
  await page.getByLabel('Password', { exact: true }).fill(user.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('unauthenticated users are redirected to login', async ({ page }) => {
  await page.goto('/warehouse')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Operator access' })).toBeVisible()
})

test('admin signs in and loads API-backed warehouse map data', async ({ page }) => {
  const mapResponse = page.waitForResponse((response) => response.url().includes('/api/warehouse/map/') && response.ok())
  await login(page, credentials.admin)
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Seven-day occupancy' })).toBeVisible()
  await expect(page.locator('[title$="bays occupied"]')).toHaveCount(7)
  await page.getByRole('link', { name: 'Warehouse' }).click()
  const response = await mapResponse
  const map = await response.json() as { locations: unknown[] }
  expect(map.locations).toHaveLength(25)
  await expect(page.getByRole('button', { name: /Location A1, transfer point/ })).toBeVisible()
  await expect(page.getByText('Live storage occupancy and pallet operations.')).toBeVisible()
})

test('admin can load and unload a pallet without losing form input during polling', async ({ page }) => {
  await login(page, credentials.admin)
  await page.getByRole('link', { name: 'Warehouse' }).click()
  const mapResponse = await page.waitForResponse((response) => response.url().includes('/api/warehouse/map/') && response.ok())
  const map = await mapResponse.json() as { locations: Array<{ location_code: string; location_type: string; is_occupied: boolean }> }
  const destination = map.locations.find((location) => location.location_type === 'STORAGE' && !location.is_occupied)
  expect(destination).toBeTruthy()

  await page.getByRole('button', { name: 'Load pallet' }).click()
  const palletNumber = `E2E-${Date.now()}`
  await page.getByLabel('Pallet number').fill(palletNumber)
  await page.getByLabel('Barcode').fill(`BC-${palletNumber}`)
  await page.getByLabel('Product name').fill('Playwright verification pallet')
  await page.getByLabel('Quantity').fill('1')
  await page.getByLabel('Destination location').selectOption(destination!.location_code)
  await page.waitForTimeout(5500)
  await expect(page.getByLabel('Pallet number')).toHaveValue(palletNumber)
  await page.getByRole('button', { name: 'Load pallet', exact: true }).last().click()
  const occupiedCell = page.getByRole('button', { name: new RegExp(`Location ${destination!.location_code}, occupied, pallet ${palletNumber}`) })
  await expect(occupiedCell).toBeVisible({ timeout: 10_000 })
  await occupiedCell.click()
  await page.getByRole('button', { name: 'Unload pallet', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Unload pallet?' })).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Unload pallet' }).click()
  await expect(page.getByRole('button', { name: new RegExp(`Location ${destination!.location_code}, free`) })).toBeVisible({ timeout: 10_000 })
})

test('auditor cannot load stock through the API', async ({ page }) => {
  await login(page, credentials.auditor)
  await page.getByRole('link', { name: 'Warehouse' }).click()
  await expect(page.getByRole('button', { name: 'Load pallet' })).toHaveCount(0)
  const token = await page.evaluate(() => localStorage.getItem('wms_access_token'))
  expect(token).toBeTruthy()
  const response = await page.request.post(`${process.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'}/api/pallets/load/`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { pallet_number: `FORBIDDEN-${Date.now()}`, barcode: `FORBIDDEN-${Date.now()}`, product_name: 'Forbidden', quantity: 1, destination: 'A2' },
  })
  expect(response.status()).toBe(403)
})

test('technician cannot open user administration', async ({ page }) => {
  await login(page, credentials.technician)
  await expect(page).toHaveURL(/\/warehouse$/)
  await page.goto('/users')
  await expect(page).toHaveURL(/\/warehouse$/)
  await expect(page.getByRole('link', { name: 'User management' })).toHaveCount(0)
})

test('warehouse layout fits a mobile viewport without page-level horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page, credentials.technician)
  await expect(page).toHaveURL(/\/warehouse$/)
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible()
  const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(documentWidth).toBeLessThanOrEqual(390)
})
