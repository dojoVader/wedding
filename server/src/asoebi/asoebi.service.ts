import { BadRequestException, ForbiddenException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectRepository } from '@nestjs/typeorm'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { Repository } from 'typeorm'
import { ASOEBI_FORMS, ASOEBI_ITEMS, type AsoebiForm, type AsoebiItemId, DEFAULT_DEADLINE } from './catalogue.js'
import { CreateAsoebiOrderDto } from './dto/request/create-asoebi-order.dto.js'
import { AsoebiOrderResponse, AsoebiOrderResultResponse } from './dto/response/asoebi-order.response.js'
import { AsoebiOrder, AsoebiOrderStatus } from './entities/asoebi-order.entity.js'
import { detectProofType, UploadedProof } from './proof-file.js'

@Injectable()
export class AsoebiService implements OnModuleInit {
  private readonly dir: string
  private readonly deadline: Date

  constructor(
    @InjectRepository(AsoebiOrder) private readonly orders: Repository<AsoebiOrder>,
    config: ConfigService,
  ) {
    // Proofs of payment are private: they live outside the website, and only signed-in
    // admins can open them.
    this.dir = join(resolve(config.get<string>('UPLOADS_DIR') || 'uploads'), 'asoebi')
    this.deadline = new Date(config.get<string>('ASOEBI_DEADLINE') || DEFAULT_DEADLINE)
  }

  async onModuleInit() {
    await mkdir(this.dir, { recursive: true })
  }

  get closed() {
    return Date.now() > this.deadline.getTime()
  }

  async create(dto: CreateAsoebiOrderDto, proof: UploadedProof | undefined): Promise<AsoebiOrderResultResponse> {
    if (this.closed) throw new ForbiddenException('Sorry, Aso Ebi orders are now closed.')
    if (!proof?.size) throw new BadRequestException('Please upload your proof of payment.')
    const kind = detectProofType(proof.buffer)
    if (!kind) throw new BadRequestException('Proof of payment must be a JPG, PNG or PDF file.')

    if (new Set(dto.items.map((i) => i.id)).size !== dto.items.length)
      throw new BadRequestException('Please list each item once.')
    const sold: readonly AsoebiItemId[] = ASOEBI_FORMS[dto.form]
    if (dto.items.some((i) => !sold.includes(i.id)))
      throw new BadRequestException('One of the items isn’t on the list. Please refresh the page and try again.')
    // Titles and prices come from the server's list, never from the browser.
    const items = dto.items.map(({ id, qty }) => ({ id, qty, title: ASOEBI_ITEMS[id].title, price: ASOEBI_ITEMS[id].price }))
    const total = items.reduce((sum, i) => sum + i.qty * i.price, 0)

    const id = randomUUID()
    const proofPath = `${id}.${kind.ext}`
    await writeFile(join(this.dir, proofPath), proof.buffer, { flag: 'wx' })
    try {
      const order = await this.orders.save(
        this.orders.create({
          id,
          form: dto.form,
          name: dto.name,
          phone: dto.phone,
          email: dto.email ?? null,
          deliveryAddress: dto.address ?? null,
          items,
          total,
          proofPath,
          proofType: kind.type,
        }),
      )
      return AsoebiOrderResultResponse.from(order)
    } catch (err) {
      await unlink(join(this.dir, proofPath)).catch(() => {})
      throw err
    }
  }

  /** Orders from one form, or all of them. */
  async list(form?: AsoebiForm): Promise<AsoebiOrderResponse[]> {
    const orders = await this.orders.find({ where: form ? { form } : {}, order: { createdAt: 'DESC' } })
    return orders.map(AsoebiOrderResponse.from)
  }

  async proof(id: string): Promise<{ data: Buffer; type: string; name: string }> {
    const order = await this.find(id)
    try {
      return { data: await readFile(join(this.dir, order.proofPath)), type: order.proofType, name: order.proofPath }
    } catch {
      throw new NotFoundException('The proof of payment file is missing.')
    }
  }

  async setStatus(id: string, status: AsoebiOrderStatus): Promise<AsoebiOrderResponse> {
    const order = await this.find(id)
    order.status = status
    return AsoebiOrderResponse.from(await this.orders.save(order))
  }

  /** Deletes an order and its proof file. */
  async remove(id: string): Promise<void> {
    const order = await this.find(id)
    await this.orders.delete({ id })
    await unlink(join(this.dir, order.proofPath)).catch(() => {})
  }

  private async find(id: string) {
    const order = await this.orders.findOneBy({ id })
    if (!order) throw new NotFoundException('Order not found.')
    return order
  }
}
