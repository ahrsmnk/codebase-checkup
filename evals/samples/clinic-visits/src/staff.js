import { hashPassword } from './passwords.js'

const STAFF = [
  { email: 'dr.lind@clinic.example', role: 'doctor', name: 'Dr. Lind', password: 'LIND_FIRST_PASSWORD' },
  { email: 'dr.okoye@clinic.example', role: 'doctor', name: 'Dr. Okoye', password: 'OKOYE_FIRST_PASSWORD' },
  { email: 'desk@clinic.example', role: 'desk', name: 'Front desk (all shifts)', password: 'DESK_PASSWORD' }
]

export function addStaff(store, environment = process.env) {
  for (const { email, role, name, password } of STAFF) {
    if (environment[password] && !store.userByEmail(email)) store.addUser(email, hashPassword(environment[password]), role, name)
  }
}
