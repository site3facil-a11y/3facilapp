export type StoreType = 'veiculo' | 'imovel' | 'produto' | 'servico';

export type UserRole = 'lojista' | 'owner' | 'manager' | 'admin' | string;

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  role: UserRole;
  storeId: string;
}

export interface StoreInfo {
  id?: string;
  name: string;
  type: StoreType;
  isPublished: boolean;
  slug?: string;
  slogan?: string;
  description?: string;
  logo?: string;
  logoUrl?: string;
  bannerUrl?: string;
  themeColor?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  instagram?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  ownerDocument?: string;
  enableWhatsApp?: boolean;
  enableEmailProposal?: boolean;
}

export type LeadStatus =
  | 'novo'
  | 'em_contato'
  | 'proposta_enviada'
  | 'fechado'
  | 'arquivado';

export type AppointmentStatus = 'pendente' | 'confirmado' | 'reagendado' | string;

export type ServiceLocationType = 'estabelecimento' | 'domicilio' | 'online' | string;

export type PreferredPeriod = 'manha' | 'tarde' | 'noite' | 'sabado' | string;

export type MessageChannel = 'app' | 'email' | 'whatsapp_log' | 'nota_interna';

export interface DashboardItemsStats {
  total: number;
  active: number;
  featured: number;
}

export interface DashboardCrmStats {
  total: number;
  pipelineValue: number;
  unreadLeads: number;
  unreadMessages: number;
  byStatus: Partial<Record<LeadStatus, number>> & Record<string, number>;
}

export interface RecentLeadSummary {
  id: string;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  status: LeadStatus;
  estimatedValue?: number;
  value?: number;
  proposalValue?: number;
  itemTitle?: string;
  item?: {
    id: string;
    title: string;
    price?: number;
  };
  unreadCount?: number;
  appointmentStatus?: AppointmentStatus;
  preferredDate?: string;
  preferredTime?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DashboardResponse {
  store: StoreInfo;
  itemsStats: DashboardItemsStats;
  crmStats: DashboardCrmStats;
  recentLeads: RecentLeadSummary[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

export type ItemStatus =
  | 'ativo'
  | 'disponivel'
  | 'inativo'
  | 'rascunho'
  | 'pausado'
  | 'reservado'
  | 'vendido'
  | 'alugado'
  | 'esgotado'
  | string;

export interface ItemVariation {
  name: string;
  options: string[];
}

export interface CatalogItem {
  id: string;
  storeId?: string;
  itemType?: StoreType | string;
  title: string;
  description?: string;
  price?: number | null;
  status: ItemStatus;
  featured: boolean;
  images: string[];
  createdAt?: string;
  updatedAt?: string;

  // Campos estruturados opcionais retornados pela API
  details?: Record<string, unknown>;
  specifications?: Record<string, unknown>;
  attributes?: Record<string, unknown>;

  // Veículo
  brand?: string;
  marca?: string;
  model?: string;
  modelo?: string;
  version?: string;
  versao?: string;
  yearFab?: number | string;
  yearFabrication?: number | string;
  anoFabricacao?: number | string;
  yearModel?: number | string;
  anoModelo?: number | string;
  mileage?: number | string;
  km?: number | string;
  transmission?: string;
  cambio?: string;
  fuel?: string;
  combustivel?: string;
  color?: string;
  cor?: string;
  doors?: number | string;
  portas?: number | string;
  plateEnd?: string;
  finalPlaca?: string;
  fipePrice?: number | string;
  fipe?: number | string;
  uniqueOwner?: boolean;
  inspectionsDone?: boolean;
  warranty?: boolean;
  accessories?: string[] | string;

  // Imóvel
  propertyType?: string;
  tipoImovel?: string;
  transactionType?: 'venda' | 'aluguel' | string;
  purpose?: 'venda' | 'aluguel' | string;
  finalidade?: 'venda' | 'aluguel' | string;
  area?: number | string;
  areaUtil?: number | string;
  bedrooms?: number | string;
  quartos?: number | string;
  suites?: number | string;
  bathrooms?: number | string;
  banheiros?: number | string;
  parkingSpaces?: number | string;
  garageSpots?: number | string;
  vagas?: number | string;
  address?: string;
  endereco?: string;
  neighborhood?: string;
  bairro?: string;
  city?: string;
  cidade?: string;
  state?: string;
  uf?: string;
  condoFee?: number | string;
  condominio?: number | string;
  iptu?: number | string;
  amenities?: string[] | string;

  // Produto
  category?: string;
  categoria?: string;
  sku?: string;
  colors?: string[] | string;
  promotionalPrice?: number | string;
  promoPrice?: number | string;
  precoPromocional?: number | string;
  inStock?: boolean;
  stockQuantity?: number | string;
  condition?: 'novo' | 'usado' | 'reembalado' | string;
  condicao?: 'novo' | 'usado' | 'reembalado' | string;
  variations?: ItemVariation[] | string[];
  variacoes?: ItemVariation[] | string[];

  // Serviço
  priceType?: 'fixo' | 'a_partir_de' | 'sob_consulta' | string;
  tipoPreco?: 'fixo' | 'a_partir_de' | 'sob_consulta' | string;
  estimatedDuration?: string;
  duracaoEstimada?: string;
  includedItems?: string[] | string;
  itensInclusos?: string[] | string;

  [key: string]: unknown;
}

export interface Lead {
  id: string;
  storeId?: string;
  itemId?: string;
  itemTitle?: string;
  itemType?: StoreType | string;
  itemPrice?: number;
  item?: {
    id: string;
    title: string;
    price?: number;
    images?: string[];
  };
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  clientMessage?: string;
  status: LeadStatus;
  notes?: string;
  estimatedValue?: number;
  value?: number;
  proposalValue?: number;
  source?: string;
  unreadCount?: number;
  lastMessagePreview?: string;
  lastMessageAt?: string;
  messages?: LeadMessage[];

  // Pedido / Pagamento (Produto)
  orderType?: 'retirada' | 'entrega' | string;
  deliveryAddress?: string;
  changeFor?: string;
  quantity?: number;
  paymentMethod?: string;

  // Veículo
  downPayment?: number;
  testDriveRequested?: boolean;
  tradeDetails?: string;

  // Imóvel
  visitType?: 'agendar_visita' | 'alugar' | 'comprar' | string;
  useFgts?: boolean;

  // Agendamento (Serviço / Imóvel / Veículo)
  appointmentStatus?: AppointmentStatus;
  preferredDate?: string;
  preferredPeriod?: PreferredPeriod;
  preferredTime?: string;
  serviceLocationType?: ServiceLocationType;
  appointmentNote?: string;
  appointmentUpdatedAt?: string;

  createdAt: string;
  updatedAt?: string;
}

export interface LeadSchedulePayload {
  status?: LeadStatus;
  appointmentStatus: 'confirmado' | 'reagendado' | 'pendente';
  preferredDate?: string;
  preferredPeriod?: PreferredPeriod;
  preferredTime?: string;
  serviceLocationType?: ServiceLocationType;
  appointmentNote?: string;
  notifyEmail?: boolean;
}

export interface LeadMessage {
  id: string;
  leadId?: string;
  content: string;
  channel: MessageChannel;
  subject?: string;
  senderType?: 'client' | 'lojista' | 'merchant' | 'system' | string;
  direction?: 'inbound' | 'outbound' | string;
  isFromClient?: boolean;
  isRead?: boolean;
  readAt?: string | null;
  emailStatus?: {
    sent: boolean;
    error?: string;
  };
  createdAt: string;
}

export interface InboxConversation {
  leadId: string;
  id: string;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  status: LeadStatus;
  itemTitle?: string;
  itemId?: string;
  unreadCount: number;
  lastMessagePreview: string;
  lastMessageAt: string;
  lastChannel?: MessageChannel;
}

export interface UploadResponse {
  url: string;
  thumbnailUrl?: string;
  filename: string;
}
