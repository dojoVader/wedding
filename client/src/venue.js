// The venue, as shown on the homepage map and the Details page.
export const VENUE = "Marcellina's Place"
export const ADDRESS = '36 Isaac John Street, Ikeja GRA, Lagos'

const place = encodeURIComponent(`${VENUE}, ${ADDRESS}`)
// Google's embeddable map; it needs no API key.
export const mapUrl = `https://www.google.com/maps?q=${place}&z=16&output=embed`
// Opens Google Maps with a live route from wherever the guest is.
export const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place}`
