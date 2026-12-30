import { IsUrl } from 'class-validator'

export class EnableDeliveryReportsDto {
  // The website's own address, e.g. https://example.com, as the admin's browser sees it.
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true, require_tld: true, disallow_auth: true },
    { message: 'Delivery reports only work on the live website, because KudiSMS must be able to reach it.' },
  )
  site!: string
}
