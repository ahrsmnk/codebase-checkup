# Interface of the carrier

## Prices

| Weight up to | Price |
| ---: | ---: |
| 1 kg | 4.20 EUR |
| 5 kg | 6.90 EUR |
| 20 kg | 11.90 EUR |

## Parcel

### `POST /parcels`

Makes a new parcel. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `grams` | number | the weight in grams |
| `cents` | number | an amount in cents |
| `note` | text | a free text for the driver |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The parcel is stored |
| 404 | No parcel has this number |
| 409 | The parcel has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /parcels/{id}`

Gives one parcel. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `day` | date | the day in the time zone of the depot |
| `note` | text | a free text for the driver |
| `reference` | text | the number of the shop, at most 35 letters |
| `depot` | text | the short name of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The parcel is stored |
| 404 | No parcel has this number |
| 409 | The parcel has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /parcels/{id}`

Changes a parcel. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `depot` | text | the short name of the depot |
| `width` | number | in millimeters |
| `cents` | number | an amount in cents |
| `height` | number | in millimeters |
| `reference` | text | the number of the shop, at most 35 letters |

| Status | Meaning |
| :--- | :--- |
| 200 | The parcel is stored |
| 404 | No parcel has this number |
| 409 | The parcel has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /parcels/{id}`

Cancels a parcel. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `grams` | number | the weight in grams |
| `width` | number | in millimeters |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `day` | date | the day in the time zone of the depot |
| `note` | text | a free text for the driver |

| Status | Meaning |
| :--- | :--- |
| 200 | The parcel is stored |
| 404 | No parcel has this number |
| 409 | The parcel has a state that does not permit this |
| 503 | The carrier is busy |

## Pickup

### `POST /pickups`

Makes a new pickup. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `note` | text | a free text for the driver |
| `cents` | number | an amount in cents |
| `grams` | number | the weight in grams |
| `reference` | text | the number of the shop, at most 35 letters |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |

| Status | Meaning |
| :--- | :--- |
| 200 | The pickup is stored |
| 404 | No pickup has this number |
| 409 | The pickup has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /pickups/{id}`

Gives one pickup. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `height` | number | in millimeters |
| `grams` | number | the weight in grams |
| `note` | text | a free text for the driver |
| `day` | date | the day in the time zone of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The pickup is stored |
| 404 | No pickup has this number |
| 409 | The pickup has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /pickups/{id}`

Changes a pickup. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `note` | text | a free text for the driver |
| `depot` | text | the short name of the depot |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The pickup is stored |
| 404 | No pickup has this number |
| 409 | The pickup has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /pickups/{id}`

Cancels a pickup. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `depot` | text | the short name of the depot |
| `grams` | number | the weight in grams |
| `note` | text | a free text for the driver |
| `width` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The pickup is stored |
| 404 | No pickup has this number |
| 409 | The pickup has a state that does not permit this |
| 503 | The carrier is busy |

## Return

### `POST /returns`

Makes a new return. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `cents` | number | an amount in cents |
| `note` | text | a free text for the driver |
| `depot` | text | the short name of the depot |
| `width` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The return is stored |
| 404 | No return has this number |
| 409 | The return has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /returns/{id}`

Gives one return. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `reference` | text | the number of the shop, at most 35 letters |
| `height` | number | in millimeters |
| `contact` | text | the telephone number or the mail address |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |

| Status | Meaning |
| :--- | :--- |
| 200 | The return is stored |
| 404 | No return has this number |
| 409 | The return has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /returns/{id}`

Changes a return. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `width` | number | in millimeters |
| `grams` | number | the weight in grams |
| `contact` | text | the telephone number or the mail address |
| `depot` | text | the short name of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The return is stored |
| 404 | No return has this number |
| 409 | The return has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /returns/{id}`

Cancels a return. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `height` | number | in millimeters |
| `cents` | number | an amount in cents |
| `depot` | text | the short name of the depot |
| `grams` | number | the weight in grams |
| `note` | text | a free text for the driver |

| Status | Meaning |
| :--- | :--- |
| 200 | The return is stored |
| 404 | No return has this number |
| 409 | The return has a state that does not permit this |
| 503 | The carrier is busy |

## Route

### `POST /routes`

Makes a new route. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `grams` | number | the weight in grams |
| `cents` | number | an amount in cents |
| `width` | number | in millimeters |
| `depot` | text | the short name of the depot |
| `reference` | text | the number of the shop, at most 35 letters |

| Status | Meaning |
| :--- | :--- |
| 200 | The route is stored |
| 404 | No route has this number |
| 409 | The route has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /routes/{id}`

Gives one route. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `note` | text | a free text for the driver |
| `reference` | text | the number of the shop, at most 35 letters |
| `contact` | text | the telephone number or the mail address |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `day` | date | the day in the time zone of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The route is stored |
| 404 | No route has this number |
| 409 | The route has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /routes/{id}`

Changes a route. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `width` | number | in millimeters |
| `height` | number | in millimeters |
| `contact` | text | the telephone number or the mail address |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `day` | date | the day in the time zone of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The route is stored |
| 404 | No route has this number |
| 409 | The route has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /routes/{id}`

Cancels a route. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `day` | date | the day in the time zone of the depot |
| `grams` | number | the weight in grams |
| `note` | text | a free text for the driver |
| `width` | number | in millimeters |
| `contact` | text | the telephone number or the mail address |

| Status | Meaning |
| :--- | :--- |
| 200 | The route is stored |
| 404 | No route has this number |
| 409 | The route has a state that does not permit this |
| 503 | The carrier is busy |

## Depot

### `POST /depots`

Makes a new depot. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `cents` | number | an amount in cents |
| `day` | date | the day in the time zone of the depot |
| `height` | number | in millimeters |
| `grams` | number | the weight in grams |

| Status | Meaning |
| :--- | :--- |
| 200 | The depot is stored |
| 404 | No depot has this number |
| 409 | The depot has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /depots/{id}`

Gives one depot. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `height` | number | in millimeters |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `grams` | number | the weight in grams |
| `day` | date | the day in the time zone of the depot |
| `reference` | text | the number of the shop, at most 35 letters |

| Status | Meaning |
| :--- | :--- |
| 200 | The depot is stored |
| 404 | No depot has this number |
| 409 | The depot has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /depots/{id}`

Changes a depot. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `reference` | text | the number of the shop, at most 35 letters |
| `grams` | number | the weight in grams |
| `cents` | number | an amount in cents |
| `depot` | text | the short name of the depot |
| `contact` | text | the telephone number or the mail address |

| Status | Meaning |
| :--- | :--- |
| 200 | The depot is stored |
| 404 | No depot has this number |
| 409 | The depot has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /depots/{id}`

Cancels a depot. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `height` | number | in millimeters |
| `grams` | number | the weight in grams |
| `note` | text | a free text for the driver |
| `day` | date | the day in the time zone of the depot |
| `contact` | text | the telephone number or the mail address |

| Status | Meaning |
| :--- | :--- |
| 200 | The depot is stored |
| 404 | No depot has this number |
| 409 | The depot has a state that does not permit this |
| 503 | The carrier is busy |

## Driver

### `POST /drivers`

Makes a new driver. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `contact` | text | the telephone number or the mail address |
| `reference` | text | the number of the shop, at most 35 letters |
| `width` | number | in millimeters |
| `day` | date | the day in the time zone of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The driver is stored |
| 404 | No driver has this number |
| 409 | The driver has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /drivers/{id}`

Gives one driver. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `note` | text | a free text for the driver |
| `cents` | number | an amount in cents |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `reference` | text | the number of the shop, at most 35 letters |
| `day` | date | the day in the time zone of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The driver is stored |
| 404 | No driver has this number |
| 409 | The driver has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /drivers/{id}`

Changes a driver. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `day` | date | the day in the time zone of the depot |
| `depot` | text | the short name of the depot |
| `width` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The driver is stored |
| 404 | No driver has this number |
| 409 | The driver has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /drivers/{id}`

Cancels a driver. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `depot` | text | the short name of the depot |
| `note` | text | a free text for the driver |
| `cents` | number | an amount in cents |
| `contact` | text | the telephone number or the mail address |
| `width` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The driver is stored |
| 404 | No driver has this number |
| 409 | The driver has a state that does not permit this |
| 503 | The carrier is busy |

## Invoice

### `POST /invoices`

Makes a new invoice. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `cents` | number | an amount in cents |
| `day` | date | the day in the time zone of the depot |
| `height` | number | in millimeters |
| `grams` | number | the weight in grams |

| Status | Meaning |
| :--- | :--- |
| 200 | The invoice is stored |
| 404 | No invoice has this number |
| 409 | The invoice has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /invoices/{id}`

Gives one invoice. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `height` | number | in millimeters |
| `day` | date | the day in the time zone of the depot |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `cents` | number | an amount in cents |
| `reference` | text | the number of the shop, at most 35 letters |

| Status | Meaning |
| :--- | :--- |
| 200 | The invoice is stored |
| 404 | No invoice has this number |
| 409 | The invoice has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /invoices/{id}`

Changes a invoice. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `reference` | text | the number of the shop, at most 35 letters |
| `contact` | text | the telephone number or the mail address |
| `note` | text | a free text for the driver |
| `day` | date | the day in the time zone of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The invoice is stored |
| 404 | No invoice has this number |
| 409 | The invoice has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /invoices/{id}`

Cancels a invoice. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `cents` | number | an amount in cents |
| `note` | text | a free text for the driver |
| `grams` | number | the weight in grams |
| `contact` | text | the telephone number or the mail address |

| Status | Meaning |
| :--- | :--- |
| 200 | The invoice is stored |
| 404 | No invoice has this number |
| 409 | The invoice has a state that does not permit this |
| 503 | The carrier is busy |

## Claim

### `POST /claims`

Makes a new claim. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `depot` | text | the short name of the depot |
| `grams` | number | the weight in grams |
| `note` | text | a free text for the driver |
| `reference` | text | the number of the shop, at most 35 letters |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The claim is stored |
| 404 | No claim has this number |
| 409 | The claim has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /claims/{id}`

Gives one claim. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `reference` | text | the number of the shop, at most 35 letters |
| `day` | date | the day in the time zone of the depot |
| `width` | number | in millimeters |
| `cents` | number | an amount in cents |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The claim is stored |
| 404 | No claim has this number |
| 409 | The claim has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /claims/{id}`

Changes a claim. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `width` | number | in millimeters |
| `contact` | text | the telephone number or the mail address |
| `grams` | number | the weight in grams |
| `day` | date | the day in the time zone of the depot |
| `reference` | text | the number of the shop, at most 35 letters |

| Status | Meaning |
| :--- | :--- |
| 200 | The claim is stored |
| 404 | No claim has this number |
| 409 | The claim has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /claims/{id}`

Cancels a claim. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `note` | text | a free text for the driver |
| `width` | number | in millimeters |
| `cents` | number | an amount in cents |
| `depot` | text | the short name of the depot |
| `grams` | number | the weight in grams |

| Status | Meaning |
| :--- | :--- |
| 200 | The claim is stored |
| 404 | No claim has this number |
| 409 | The claim has a state that does not permit this |
| 503 | The carrier is busy |

## Customs form

### `POST /customs-forms`

Makes a new customs form. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `grams` | number | the weight in grams |
| `contact` | text | the telephone number or the mail address |
| `height` | number | in millimeters |
| `note` | text | a free text for the driver |
| `width` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The customs form is stored |
| 404 | No customs form has this number |
| 409 | The customs form has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /customs-forms/{id}`

Gives one customs form. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `depot` | text | the short name of the depot |
| `contact` | text | the telephone number or the mail address |
| `reference` | text | the number of the shop, at most 35 letters |
| `note` | text | a free text for the driver |
| `grams` | number | the weight in grams |

| Status | Meaning |
| :--- | :--- |
| 200 | The customs form is stored |
| 404 | No customs form has this number |
| 409 | The customs form has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /customs-forms/{id}`

Changes a customs form. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `grams` | number | the weight in grams |
| `depot` | text | the short name of the depot |
| `height` | number | in millimeters |
| `note` | text | a free text for the driver |

| Status | Meaning |
| :--- | :--- |
| 200 | The customs form is stored |
| 404 | No customs form has this number |
| 409 | The customs form has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /customs-forms/{id}`

Cancels a customs form. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `grams` | number | the weight in grams |
| `reference` | text | the number of the shop, at most 35 letters |
| `height` | number | in millimeters |
| `day` | date | the day in the time zone of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The customs form is stored |
| 404 | No customs form has this number |
| 409 | The customs form has a state that does not permit this |
| 503 | The carrier is busy |

## Address

### `POST /addresss`

Makes a new address. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `grams` | number | the weight in grams |
| `width` | number | in millimeters |
| `depot` | text | the short name of the depot |
| `note` | text | a free text for the driver |

| Status | Meaning |
| :--- | :--- |
| 200 | The address is stored |
| 404 | No address has this number |
| 409 | The address has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /addresss/{id}`

Gives one address. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `depot` | text | the short name of the depot |
| `cents` | number | an amount in cents |
| `day` | date | the day in the time zone of the depot |
| `contact` | text | the telephone number or the mail address |
| `reference` | text | the number of the shop, at most 35 letters |

| Status | Meaning |
| :--- | :--- |
| 200 | The address is stored |
| 404 | No address has this number |
| 409 | The address has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /addresss/{id}`

Changes a address. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `note` | text | a free text for the driver |
| `depot` | text | the short name of the depot |
| `height` | number | in millimeters |
| `contact` | text | the telephone number or the mail address |

| Status | Meaning |
| :--- | :--- |
| 200 | The address is stored |
| 404 | No address has this number |
| 409 | The address has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /addresss/{id}`

Cancels a address. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `reference` | text | the number of the shop, at most 35 letters |
| `contact` | text | the telephone number or the mail address |
| `depot` | text | the short name of the depot |
| `height` | number | in millimeters |
| `grams` | number | the weight in grams |

| Status | Meaning |
| :--- | :--- |
| 200 | The address is stored |
| 404 | No address has this number |
| 409 | The address has a state that does not permit this |
| 503 | The carrier is busy |

## Time window

### `POST /time-windows`

Makes a new time window. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `grams` | number | the weight in grams |
| `day` | date | the day in the time zone of the depot |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `width` | number | in millimeters |
| `contact` | text | the telephone number or the mail address |

| Status | Meaning |
| :--- | :--- |
| 200 | The time window is stored |
| 404 | No time window has this number |
| 409 | The time window has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /time-windows/{id}`

Gives one time window. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `depot` | text | the short name of the depot |
| `cents` | number | an amount in cents |
| `note` | text | a free text for the driver |

| Status | Meaning |
| :--- | :--- |
| 200 | The time window is stored |
| 404 | No time window has this number |
| 409 | The time window has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /time-windows/{id}`

Changes a time window. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `depot` | text | the short name of the depot |
| `grams` | number | the weight in grams |
| `reference` | text | the number of the shop, at most 35 letters |

| Status | Meaning |
| :--- | :--- |
| 200 | The time window is stored |
| 404 | No time window has this number |
| 409 | The time window has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /time-windows/{id}`

Cancels a time window. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `grams` | number | the weight in grams |
| `reference` | text | the number of the shop, at most 35 letters |
| `width` | number | in millimeters |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The time window is stored |
| 404 | No time window has this number |
| 409 | The time window has a state that does not permit this |
| 503 | The carrier is busy |

## Insurance

### `POST /insurances`

Makes a new insurance. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `day` | date | the day in the time zone of the depot |
| `cents` | number | an amount in cents |
| `reference` | text | the number of the shop, at most 35 letters |
| `depot` | text | the short name of the depot |
| `note` | text | a free text for the driver |

| Status | Meaning |
| :--- | :--- |
| 200 | The insurance is stored |
| 404 | No insurance has this number |
| 409 | The insurance has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /insurances/{id}`

Gives one insurance. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `height` | number | in millimeters |
| `depot` | text | the short name of the depot |
| `grams` | number | the weight in grams |
| `note` | text | a free text for the driver |

| Status | Meaning |
| :--- | :--- |
| 200 | The insurance is stored |
| 404 | No insurance has this number |
| 409 | The insurance has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /insurances/{id}`

Changes a insurance. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `reference` | text | the number of the shop, at most 35 letters |
| `grams` | number | the weight in grams |
| `day` | date | the day in the time zone of the depot |
| `height` | number | in millimeters |
| `cents` | number | an amount in cents |

| Status | Meaning |
| :--- | :--- |
| 200 | The insurance is stored |
| 404 | No insurance has this number |
| 409 | The insurance has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /insurances/{id}`

Cancels a insurance. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `note` | text | a free text for the driver |
| `depot` | text | the short name of the depot |
| `contact` | text | the telephone number or the mail address |
| `grams` | number | the weight in grams |

| Status | Meaning |
| :--- | :--- |
| 200 | The insurance is stored |
| 404 | No insurance has this number |
| 409 | The insurance has a state that does not permit this |
| 503 | The carrier is busy |

## Pallet

### `POST /pallets`

Makes a new pallet. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `grams` | number | the weight in grams |
| `width` | number | in millimeters |
| `reference` | text | the number of the shop, at most 35 letters |
| `note` | text | a free text for the driver |
| `depot` | text | the short name of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The pallet is stored |
| 404 | No pallet has this number |
| 409 | The pallet has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /pallets/{id}`

Gives one pallet. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `height` | number | in millimeters |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `contact` | text | the telephone number or the mail address |
| `cents` | number | an amount in cents |
| `grams` | number | the weight in grams |

| Status | Meaning |
| :--- | :--- |
| 200 | The pallet is stored |
| 404 | No pallet has this number |
| 409 | The pallet has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /pallets/{id}`

Changes a pallet. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `reference` | text | the number of the shop, at most 35 letters |
| `note` | text | a free text for the driver |
| `height` | number | in millimeters |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `cents` | number | an amount in cents |

| Status | Meaning |
| :--- | :--- |
| 200 | The pallet is stored |
| 404 | No pallet has this number |
| 409 | The pallet has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /pallets/{id}`

Cancels a pallet. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `note` | text | a free text for the driver |
| `contact` | text | the telephone number or the mail address |
| `cents` | number | an amount in cents |
| `width` | number | in millimeters |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The pallet is stored |
| 404 | No pallet has this number |
| 409 | The pallet has a state that does not permit this |
| 503 | The carrier is busy |

## Locker

### `POST /lockers`

Makes a new locker. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `reference` | text | the number of the shop, at most 35 letters |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `note` | text | a free text for the driver |
| `depot` | text | the short name of the depot |
| `cents` | number | an amount in cents |

| Status | Meaning |
| :--- | :--- |
| 200 | The locker is stored |
| 404 | No locker has this number |
| 409 | The locker has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /lockers/{id}`

Gives one locker. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `reference` | text | the number of the shop, at most 35 letters |
| `cents` | number | an amount in cents |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `depot` | text | the short name of the depot |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The locker is stored |
| 404 | No locker has this number |
| 409 | The locker has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /lockers/{id}`

Changes a locker. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `note` | text | a free text for the driver |
| `width` | number | in millimeters |
| `contact` | text | the telephone number or the mail address |
| `grams` | number | the weight in grams |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The locker is stored |
| 404 | No locker has this number |
| 409 | The locker has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /lockers/{id}`

Cancels a locker. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `depot` | text | the short name of the depot |
| `grams` | number | the weight in grams |
| `width` | number | in millimeters |
| `contact` | text | the telephone number or the mail address |

| Status | Meaning |
| :--- | :--- |
| 200 | The locker is stored |
| 404 | No locker has this number |
| 409 | The locker has a state that does not permit this |
| 503 | The carrier is busy |

## Signature

### `POST /signatures`

Makes a new signature. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `depot` | text | the short name of the depot |
| `note` | text | a free text for the driver |
| `width` | number | in millimeters |
| `reference` | text | the number of the shop, at most 35 letters |
| `cents` | number | an amount in cents |

| Status | Meaning |
| :--- | :--- |
| 200 | The signature is stored |
| 404 | No signature has this number |
| 409 | The signature has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /signatures/{id}`

Gives one signature. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `width` | number | in millimeters |
| `depot` | text | the short name of the depot |
| `grams` | number | the weight in grams |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The signature is stored |
| 404 | No signature has this number |
| 409 | The signature has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /signatures/{id}`

Changes a signature. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `note` | text | a free text for the driver |
| `grams` | number | the weight in grams |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `day` | date | the day in the time zone of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The signature is stored |
| 404 | No signature has this number |
| 409 | The signature has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /signatures/{id}`

Cancels a signature. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `depot` | text | the short name of the depot |
| `note` | text | a free text for the driver |
| `width` | number | in millimeters |
| `cents` | number | an amount in cents |

| Status | Meaning |
| :--- | :--- |
| 200 | The signature is stored |
| 404 | No signature has this number |
| 409 | The signature has a state that does not permit this |
| 503 | The carrier is busy |

## Photo

### `POST /photos`

Makes a new photo. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `day` | date | the day in the time zone of the depot |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `height` | number | in millimeters |
| `note` | text | a free text for the driver |
| `width` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The photo is stored |
| 404 | No photo has this number |
| 409 | The photo has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /photos/{id}`

Gives one photo. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `day` | date | the day in the time zone of the depot |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `contact` | text | the telephone number or the mail address |
| `depot` | text | the short name of the depot |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The photo is stored |
| 404 | No photo has this number |
| 409 | The photo has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /photos/{id}`

Changes a photo. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `width` | number | in millimeters |
| `reference` | text | the number of the shop, at most 35 letters |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `note` | text | a free text for the driver |

| Status | Meaning |
| :--- | :--- |
| 200 | The photo is stored |
| 404 | No photo has this number |
| 409 | The photo has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /photos/{id}`

Cancels a photo. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `reference` | text | the number of the shop, at most 35 letters |
| `cents` | number | an amount in cents |
| `note` | text | a free text for the driver |
| `width` | number | in millimeters |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The photo is stored |
| 404 | No photo has this number |
| 409 | The photo has a state that does not permit this |
| 503 | The carrier is busy |

## Weight check

### `POST /weight-checks`

Makes a new weight check. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `height` | number | in millimeters |
| `note` | text | a free text for the driver |
| `cents` | number | an amount in cents |
| `width` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The weight check is stored |
| 404 | No weight check has this number |
| 409 | The weight check has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /weight-checks/{id}`

Gives one weight check. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `depot` | text | the short name of the depot |
| `cents` | number | an amount in cents |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `note` | text | a free text for the driver |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The weight check is stored |
| 404 | No weight check has this number |
| 409 | The weight check has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /weight-checks/{id}`

Changes a weight check. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `reference` | text | the number of the shop, at most 35 letters |
| `height` | number | in millimeters |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `cents` | number | an amount in cents |
| `grams` | number | the weight in grams |

| Status | Meaning |
| :--- | :--- |
| 200 | The weight check is stored |
| 404 | No weight check has this number |
| 409 | The weight check has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /weight-checks/{id}`

Cancels a weight check. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `height` | number | in millimeters |
| `cents` | number | an amount in cents |
| `contact` | text | the telephone number or the mail address |
| `width` | number | in millimeters |
| `depot` | text | the short name of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The weight check is stored |
| 404 | No weight check has this number |
| 409 | The weight check has a state that does not permit this |
| 503 | The carrier is busy |

## Redirect

### `POST /redirects`

Makes a new redirect. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `depot` | text | the short name of the depot |
| `day` | date | the day in the time zone of the depot |
| `height` | number | in millimeters |
| `cents` | number | an amount in cents |

| Status | Meaning |
| :--- | :--- |
| 200 | The redirect is stored |
| 404 | No redirect has this number |
| 409 | The redirect has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /redirects/{id}`

Gives one redirect. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `height` | number | in millimeters |
| `day` | date | the day in the time zone of the depot |
| `grams` | number | the weight in grams |
| `reference` | text | the number of the shop, at most 35 letters |

| Status | Meaning |
| :--- | :--- |
| 200 | The redirect is stored |
| 404 | No redirect has this number |
| 409 | The redirect has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /redirects/{id}`

Changes a redirect. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `height` | number | in millimeters |
| `day` | date | the day in the time zone of the depot |
| `width` | number | in millimeters |
| `contact` | text | the telephone number or the mail address |
| `depot` | text | the short name of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The redirect is stored |
| 404 | No redirect has this number |
| 409 | The redirect has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /redirects/{id}`

Cancels a redirect. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `grams` | number | the weight in grams |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `note` | text | a free text for the driver |
| `reference` | text | the number of the shop, at most 35 letters |
| `height` | number | in millimeters |

| Status | Meaning |
| :--- | :--- |
| 200 | The redirect is stored |
| 404 | No redirect has this number |
| 409 | The redirect has a state that does not permit this |
| 503 | The carrier is busy |

## Hold

### `POST /holds`

Makes a new hold. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `day` | date | the day in the time zone of the depot |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `width` | number | in millimeters |
| `height` | number | in millimeters |
| `note` | text | a free text for the driver |

| Status | Meaning |
| :--- | :--- |
| 200 | The hold is stored |
| 404 | No hold has this number |
| 409 | The hold has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /holds/{id}`

Gives one hold. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `reference` | text | the number of the shop, at most 35 letters |
| `width` | number | in millimeters |
| `height` | number | in millimeters |
| `contact` | text | the telephone number or the mail address |

| Status | Meaning |
| :--- | :--- |
| 200 | The hold is stored |
| 404 | No hold has this number |
| 409 | The hold has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /holds/{id}`

Changes a hold. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `note` | text | a free text for the driver |
| `day` | date | the day in the time zone of the depot |
| `width` | number | in millimeters |
| `cents` | number | an amount in cents |

| Status | Meaning |
| :--- | :--- |
| 200 | The hold is stored |
| 404 | No hold has this number |
| 409 | The hold has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /holds/{id}`

Cancels a hold. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `note` | text | a free text for the driver |
| `width` | number | in millimeters |
| `height` | number | in millimeters |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |

| Status | Meaning |
| :--- | :--- |
| 200 | The hold is stored |
| 404 | No hold has this number |
| 409 | The hold has a state that does not permit this |
| 503 | The carrier is busy |

## Shop

### `POST /shops`

Makes a new shop. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `contact` | text | the telephone number or the mail address |
| `grams` | number | the weight in grams |
| `cents` | number | an amount in cents |
| `depot` | text | the short name of the depot |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |

| Status | Meaning |
| :--- | :--- |
| 200 | The shop is stored |
| 404 | No shop has this number |
| 409 | The shop has a state that does not permit this |
| 503 | The carrier is busy |

### `GET /shops/{id}`

Gives one shop. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `depot` | text | the short name of the depot |
| `grams` | number | the weight in grams |
| `contact` | text | the telephone number or the mail address |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `note` | text | a free text for the driver |

| Status | Meaning |
| :--- | :--- |
| 200 | The shop is stored |
| 404 | No shop has this number |
| 409 | The shop has a state that does not permit this |
| 503 | The carrier is busy |

### `PATCH /shops/{id}`

Changes a shop. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `cents` | number | an amount in cents |
| `state` | text | one of `new`, `planned`, `moving`, `done`, `failed` |
| `grams` | number | the weight in grams |
| `width` | number | in millimeters |
| `day` | date | the day in the time zone of the depot |

| Status | Meaning |
| :--- | :--- |
| 200 | The shop is stored |
| 404 | No shop has this number |
| 409 | The shop has a state that does not permit this |
| 503 | The carrier is busy |

### `DELETE /shops/{id}`

Cancels a shop. The carrier answers in 2 seconds or less. After an error with the status 503, wait 30 seconds and send the same request again.

| Field | Type | Meaning |
| :--- | :--- | :--- |
| `width` | number | in millimeters |
| `height` | number | in millimeters |
| `contact` | text | the telephone number or the mail address |
| `depot` | text | the short name of the depot |
| `grams` | number | the weight in grams |

| Status | Meaning |
| :--- | :--- |
| 200 | The shop is stored |
| 404 | No shop has this number |
| 409 | The shop has a state that does not permit this |
| 503 | The carrier is busy |
