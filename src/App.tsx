import {useEffect, useMemo, useState, type FormEvent} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Icon} from '@astryxdesign/core/Icon';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Theme} from '@astryxdesign/core/theme';
import {VStack} from '@astryxdesign/core/VStack';
import {
  ArrowRightIcon,
  HeartIcon,
  MagnifyingGlassIcon,
  ShoppingBagIcon,
  UserCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import {themes} from './astryx-themes';
import {aureviaTheme} from './aurevia';
import {importedProducts, type Category, type Product} from './catalog';

type CartLine = {productId: string; quantity: number};
type CheckoutDetails = {email: string; termsAccepted: boolean};
type StoreConfig = {checkoutAvailable: boolean; termsUrl: string | null; privacyUrl: string | null};

const verifiedProducts: Product[] = [
  {
    id: 'moulinex-companion',
    brand: 'Moulinex',
    name: 'I-Companion Touch, 17 fonctions, XL, Eucalyptus',
    description: 'Robot cuiseur connecté, référence catalogue 8010001459.',
    price: 699.99,
    category: 'cuisine',
    label: 'Cuisine',
    image: 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&w=960&q=85',
    popularity: 3,
  },
  {
    id: 'ninja-dual-zone',
    brand: 'Ninja',
    name: 'Air Fryer DualZone, 9.5 L, 6-en-1, Gris (DZ400EU)',
    description: 'Friteuse sans huile à double compartiment.',
    price: 229.99,
    category: 'cuisine',
    label: 'À découvrir',
    image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=960&q=85',
    popularity: 2,
    isNew: true,
  },
];

const iRobotImage =
  'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=960&q=85';
const iRobotProducts: Product[] = [
  {
    id: 'irobot-max-875-black',
    brand: 'iRobot',
    name: 'Robot Roomba® Max 875 Combo + base AutoWash™ - Noir',
    description: 'Robot aspirateur laveur avec base AutoWash™.',
    price: 1199,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 20,
  },
  {
    id: 'irobot-mini-slimcharge-white',
    brand: 'iRobot',
    name: 'Roomba® Mini robot aspirateur et laveur + support SlimCharge™ — Blanc',
    description: 'Robot compact aspirateur et laveur avec support SlimCharge™.',
    price: 299,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 19,
  },
  {
    id: 'irobot-max-875-white',
    brand: 'iRobot',
    name: 'Robot Roomba® Max 875 Combo + base AutoWash™ - Blanc',
    description: 'Robot aspirateur laveur avec base AutoWash™.',
    price: 1199,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 18,
  },
  {
    id: 'irobot-plus-675-white',
    brand: 'iRobot',
    name: 'Robot Roomba® Plus 675 Combo + base AutoWash™ - Blanc',
    description: 'Robot aspirateur laveur avec base AutoWash™.',
    price: 799,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 17,
  },
  {
    id: 'irobot-plus-615',
    brand: 'iRobot',
    name: 'Robot Roomba® Plus 615 Combo + base Wash Only',
    description: 'Robot aspirateur laveur avec base Wash Only.',
    price: 699,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 16,
  },
  {
    id: 'irobot-max-775-white',
    brand: 'iRobot',
    name: 'Robot Roomba® Max 775 Combo + base AutoWash™ - Blanc',
    description: 'Robot aspirateur laveur avec base AutoWash™.',
    price: 899,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 15,
  },
  {
    id: 'irobot-max-775-black',
    brand: 'iRobot',
    name: 'Robot Roomba® Max 775 Combo + base AutoWash™ - Noir',
    description: 'Robot aspirateur laveur avec base AutoWash™.',
    price: 899,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 14,
  },
  {
    id: 'irobot-plus-575-black',
    brand: 'iRobot',
    name: 'Robot Roomba® Plus 575 Combo + base AutoWash™ - Noir',
    description: 'Robot aspirateur laveur avec base AutoWash™.',
    price: 699,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 13,
  },
  {
    id: 'irobot-plus-515-black',
    brand: 'iRobot',
    name: 'Robot Roomba® Plus 515 Combo + base AutoWash™ - Noir',
    description: 'Robot aspirateur laveur avec base AutoWash™.',
    price: 599,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 12,
  },
  {
    id: 'irobot-plus-415-black',
    brand: 'iRobot',
    name: 'Robot Roomba® Plus 415 Combo + base AutoWash™ - Noir',
    description: 'Robot aspirateur laveur avec base AutoWash™.',
    price: 499,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 11,
  },
  {
    id: 'irobot-115-autoempty-black',
    brand: 'iRobot',
    name: 'Roomba® 115 Combo + base AutoEmpty™ - Noir',
    description: 'Robot aspirateur laveur avec base AutoEmpty™.',
    price: 349,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 10,
  },
  {
    id: 'irobot-115-combo-black',
    brand: 'iRobot',
    name: 'Robot Roomba® 115 Combo - Noir',
    description: 'Robot aspirateur laveur pour l’entretien quotidien des sols.',
    price: 249,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 9,
  },
  {
    id: 'irobot-mini-autoempty-rose',
    brand: 'iRobot',
    name: 'Roomba® Mini robot aspirateur et laveur + base AutoEmpty™ — Rose',
    description: 'Robot compact aspirateur et laveur avec base AutoEmpty™.',
    price: 399,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 8,
  },
  {
    id: 'irobot-mini-autoempty-mint',
    brand: 'iRobot',
    name: 'Roomba® Mini robot aspirateur et laveur + base AutoEmpty™ — Vert menthe',
    description: 'Robot compact aspirateur et laveur avec base AutoEmpty™.',
    price: 399,
    category: 'robots',
    label: 'Robot',
    image: iRobotImage,
    popularity: 7,
  },
];

// The build-time catalog exporter reads this exact list for server-side price checks.
// oxlint-disable-next-line react/only-export-components
function getLocalProductImage(product: Product): string {
  return `/images/products/${product.id}.svg`;
}

export const products: Product[] = [...verifiedProducts, ...iRobotProducts, ...importedProducts]
  .map((product) => ({...product, image: getLocalProductImage(product)}));
const cartStorageKey = 'aurevia-cart-v1';

function loadSavedCart(): CartLine[] {
  try {
    const saved = window.localStorage.getItem(cartStorageKey);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((line): line is CartLine =>
        typeof line?.productId === 'string'
        && products.some((product) => product.id === line.productId)
        && Number.isInteger(line.quantity)
        && line.quantity > 0
        && line.quantity <= 10,
      )
      .slice(0, 30);
  } catch {
    return [];
  }
}

const brandNames = [...new Set(products.map((product) => product.brand))]
  .filter((brand) => brand !== 'iRobot')
  .sort((a, b) => a.localeCompare(b, 'fr-FR'));

const categoryCards: {
  id: Category;
  title: string;
  copy: string;
  image: string;
}[] = [
  {
    id: 'robots',
    title: 'Aspirateurs robots',
    copy: 'La maison propre, sans y penser',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'nettoyage',
    title: 'Aspirateurs & nettoyage',
    copy: 'Des gestes plus légers, chaque jour',
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'cuisine',
    title: 'Robots de cuisine',
    copy: 'Plus d’idées, moins de préparation',
    image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'maison',
    title: 'Petit électroménager',
    copy: 'Les détails qui changent la routine',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85',
  },
];

const categoryNames: Record<Category, string> = {
  robots: 'Aspirateurs robots',
  nettoyage: 'Aspirateurs & nettoyage',
  cuisine: 'Robots de cuisine',
  maison: 'Petit électroménager',
};

const formatPrice = (price: number) =>
  new Intl.NumberFormat('fr-FR', {style: 'currency', currency: 'EUR'}).format(price);

function BrandLogo() {
  return (
    <HStack className="brand-link">
      <Link href="#accueil" label="AUREVIA, accueil" color="inherit">
        <img src="/aurevia-logo.svg" alt="AUREVIA — L’excellence au cœur de votre maison." />
      </Link>
    </HStack>
  );
}

function StoreHeader({
  cartCount,
  onCartOpen,
  search,
  onSearchChange,
  onAccountClick,
}: {
  cartCount: number;
  onCartOpen: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  onAccountClick: () => void;
}) {
  return (
    <VStack as="header" gap={0} className="site-header">
      <HStack as="p" className="announcement" justify="center">
        Une sélection pour mieux vivre chez soi, en France métropolitaine.
      </HStack>
      <HStack className="header-main" gap={4} vAlign="center">
        <BrandLogo />
        <TextInput
          label="Rechercher un produit"
          isLabelHidden
          type="search"
          value={search}
          onChange={onSearchChange}
          placeholder="Rechercher un produit, une marque…"
          startIcon={MagnifyingGlassIcon}
          hasClear
          containerClassName="search-field"
        />
        <HStack className="header-actions" gap={2} vAlign="center">
          <Button
            label="Mon compte"
            variant="ghost"
            icon={<Icon icon={UserCircleIcon} size="sm" color="inherit" />}
            onClick={onAccountClick}
          />
          <Button
            label={`Panier${cartCount > 0 ? ` (${cartCount})` : ''}`}
            variant="secondary"
            icon={<Icon icon={ShoppingBagIcon} size="sm" color="inherit" />}
            onClick={onCartOpen}
          />
        </HStack>
      </HStack>
      <HStack as="nav" className="main-nav" gap={5} justify="center" aria-label="Navigation principale">
        <Link href="#univers" color="inherit">Nos univers</Link>
        <Link href="#catalogue" color="inherit">Meilleures ventes</Link>
        <Link href="#marques" color="inherit">Nos marques</Link>
        <Link href="#contact" color="inherit">Contact</Link>
      </HStack>
    </VStack>
  );
}

function ProductCard({
  product,
  isFavorite,
  onFavorite,
  onAdd,
}: {
  product: Product;
  isFavorite: boolean;
  onFavorite: () => void;
  onAdd: () => void;
}) {
  return (
    <VStack as="article" className="product-card" gap={2}>
      <VStack as="figure" className="product-visual" gap={0}>
        <img src={product.image} alt="" loading="lazy" />
        <Text as="p" type="label" className="product-tag">
          {product.isNew ? 'Nouveauté' : product.label}
        </Text>
        <button
          type="button"
          className={`favorite-button${isFavorite ? ' is-favorite' : ''}`}
          aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          aria-pressed={isFavorite}
          onClick={onFavorite}
        >
          <Icon icon={HeartIcon} size="sm" color="inherit" />
        </button>
      </VStack>
      <VStack className="product-details" gap={1}>
        {product.brand !== 'iRobot' && (
          <Text as="p" type="label" color="secondary">
            {product.brand}
          </Text>
        )}
        <Heading level={3} className="product-title">
          {product.name}
        </Heading>
        <Text as="p" color="secondary" className="product-description">
          {product.description}
        </Text>
        <HStack className="product-price-row" gap={2} vAlign="center">
          <Text as="p" weight="semibold" className="product-price">
            {formatPrice(product.price)}
          </Text>
        </HStack>
        <Button
          label="Ajouter au panier"
          variant="primary"
          icon={<ShoppingBagIcon aria-hidden="true" />}
          onClick={onAdd}
        />
      </VStack>
    </VStack>
  );
}

function CartDrawer({
  cart,
  checkoutConfig,
  checkoutError,
  isCheckingOut,
  onClose,
  onQuantityChange,
  onRemove,
  onCheckout,
}: {
  cart: CartLine[];
  checkoutConfig: StoreConfig | null;
  checkoutError: string;
  isCheckingOut: boolean;
  onClose: () => void;
  onQuantityChange: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onCheckout: (details: CheckoutDetails) => void;
}) {
  const [email, setEmail] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const cartItems = cart
    .map((line) => ({
      line,
      product: products.find((product) => product.id === line.productId),
    }))
    .filter((item): item is {line: CartLine; product: Product} => Boolean(item.product));
  const total = cartItems.reduce(
    (sum, {line, product}) => sum + line.quantity * product.price,
    0,
  );
  const handleCheckout = (event: FormEvent<HTMLElement>) => {
    event.preventDefault();
    onCheckout({email, termsAccepted});
  };

  return (
    <VStack as="aside" className="cart-layer" gap={0}>
      <button
        type="button"
        className="cart-backdrop"
        aria-label="Fermer le panier"
        onClick={onClose}
      />
      <VStack
        as="section"
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        gap={4}
      >
        <HStack className="cart-heading" justify="between" vAlign="center">
          <Heading level={2} id="cart-title">
            Votre panier
          </Heading>
          <Button
            label="Fermer le panier"
            variant="ghost"
            isIconOnly
            icon={<Icon icon={XMarkIcon} size="sm" color="inherit" />}
            onClick={onClose}
          />
        </HStack>
        {cartItems.length === 0 ? (
          <VStack className="cart-empty" gap={2}>
            <Icon icon={ShoppingBagIcon} size="lg" color="accent" />
            <Text as="p" weight="semibold">
              Votre panier est encore vide.
            </Text>
            <Text as="p" color="secondary">
              Découvrez la sélection AUREVIA pour trouver le bon équipement.
            </Text>
            <Button label="Continuer mes achats" variant="secondary" onClick={onClose} />
          </VStack>
        ) : (
          <>
            <VStack as="ul" className="cart-lines" gap={3}>
              {cartItems.map(({line, product}) => (
                <HStack as="li" key={product.id} className="cart-line" gap={3} vAlign="center">
                  <img src={product.image} alt="" />
                  <VStack className="cart-line-copy" gap={1}>
                    {product.brand !== 'iRobot' && (
                      <Text as="p" type="label" color="secondary">
                        {product.brand}
                      </Text>
                    )}
                    <Text as="p" weight="semibold">
                      {product.name}
                    </Text>
                    <Text as="p">{formatPrice(product.price)}</Text>
                    <HStack gap={2} vAlign="center">
                      <button
                        type="button"
                        aria-label={`Retirer une unité de ${product.name}`}
                        onClick={() => onQuantityChange(product.id, -1)}
                      >
                        −
                      </button>
                      <Text as="p" aria-live="polite">
                        {line.quantity}
                      </Text>
                      <button
                        type="button"
                        aria-label={`Ajouter une unité de ${product.name}`}
                        onClick={() => onQuantityChange(product.id, 1)}
                      >
                        +
                      </button>
                      <button type="button" className="remove-line" onClick={() => onRemove(product.id)}>
                        Retirer
                      </button>
                    </HStack>
                  </VStack>
                </HStack>
              ))}
            </VStack>
            <VStack className="cart-total" gap={2}>
              <HStack justify="between">
                <Text as="p">Sous-total indicatif</Text>
                <Text as="p" weight="semibold">
                  {formatPrice(total)}
                </Text>
              </HStack>
              <Text as="p" type="supporting" color="secondary">
                Les frais de livraison définitifs seront affichés avant le paiement.
              </Text>
              <HStack as="form" className="checkout-form" gap={3} onSubmit={handleCheckout}>
                <TextInput
                  label="Votre adresse e-mail"
                  type="email"
                  value={email}
                  onChange={setEmail}
                  placeholder="nom@exemple.fr"
                  isRequired
                />
                <label className="terms-field">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(event) => setTermsAccepted(event.target.checked)}
                    required
                  />
                  <Text as="span">
                    J’accepte les{' '}
                    {checkoutConfig?.termsUrl ? (
                      <Link href={checkoutConfig.termsUrl} target="_blank" rel="noreferrer">
                        conditions de vente
                      </Link>
                    ) : (
                      'conditions de vente'
                    )}{' '}
                    et la{' '}
                    {checkoutConfig?.privacyUrl ? (
                      <Link href={checkoutConfig.privacyUrl} target="_blank" rel="noreferrer">
                        politique de confidentialité
                      </Link>
                    ) : (
                      'politique de confidentialité'
                    )}
                    .
                  </Text>
                </label>
                <Button
                  label={isCheckingOut ? 'Préparation du paiement…' : 'Continuer vers Stripe'}
                  variant="primary"
                  type="submit"
                  isLoading={isCheckingOut}
                  isDisabled={!checkoutConfig?.checkoutAvailable || isCheckingOut}
                />
              </HStack>
              <Text as="p" type="supporting" color="secondary">
                Paiement hébergé par Stripe : carte bancaire, Apple Pay ou Google Pay si disponibles.
                Klarna s’affiche uniquement si Stripe le propose pour cette commande.
              </Text>
              {checkoutError ? (
                <Text as="p" role="alert" className="error-text">
                  {checkoutError}
                </Text>
              ) : null}
              {!checkoutConfig?.checkoutAvailable && !checkoutError ? (
                <Text as="p" type="supporting" color="secondary">
                  Les commandes ouvriront après configuration des informations légales, de la livraison
                  et du compte Stripe.
                </Text>
              ) : null}
            </VStack>
          </>
        )}
      </VStack>
    </VStack>
  );
}

type AdminProduct = {
  id: string;
  name: string;
  sku: string;
  price: number;
  stockQuantity: number;
};

type AdminOrder = {
  id: string;
  status: string;
  customer_email: string | null;
  customer_name: string | null;
  shipping_details: {address?: {line1?: string; line2?: string; postal_code?: string; city?: string; country?: string}} | null;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  created_at: string;
  items: {name: string; sku: string; quantity: number; unitPriceCents: number}[];
};

type AdminData = {products: AdminProduct[]; orders: AdminOrder[]};

function AdminDashboard() {
  const [token, setToken] = useState('');
  const [data, setData] = useState<AdminData | null>(null);
  const [stockValues, setStockValues] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [savingProductId, setSavingProductId] = useState('');

  const loadData = async (event?: FormEvent<HTMLElement>) => {
    event?.preventDefault();
    setError('');
    setMessage('');
    setIsLoading(true);
    try {
      const response = await fetch('/api/admin-data.php', {
        headers: {Authorization: `Bearer ${token}`},
      });
      const result = (await response.json()) as AdminData & {error?: string};
      if (!response.ok) throw new Error(result.error ?? 'Accès à la gestion refusé.');
      setData(result);
      setStockValues(Object.fromEntries(result.products.map((product) => [product.id, String(product.stockQuantity)])));
    } catch (loadError) {
      setData(null);
      setError(loadError instanceof Error ? loadError.message : 'Les données de gestion sont indisponibles.');
    } finally {
      setIsLoading(false);
    }
  };

  const saveStock = async (product: AdminProduct) => {
    setError('');
    setMessage('');
    setSavingProductId(product.id);
    try {
      const response = await fetch('/api/admin-inventory.php', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: product.id,
          stockQuantity: stockValues[product.id],
        }),
      });
      const result = (await response.json()) as {error?: string; stockQuantity?: number};
      if (!response.ok) throw new Error(result.error ?? 'Le stock n’a pas pu être enregistré.');
      setData((current) => current
        ? {
            ...current,
            products: current.products.map((item) =>
              item.id === product.id ? {...item, stockQuantity: result.stockQuantity ?? item.stockQuantity} : item,
            ),
          }
        : current);
      setMessage(`Stock mis à jour pour ${product.name}.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Le stock n’a pas pu être enregistré.');
    } finally {
      setSavingProductId('');
    }
  };

  const visibleProducts = (data?.products ?? []).filter((product) =>
    `${product.name} ${product.sku}`.toLocaleLowerCase('fr-FR').includes(search.trim().toLocaleLowerCase('fr-FR')),
  );

  return (
    <Theme theme={themes.neutral} mode="light">
      <Theme theme={aureviaTheme} mode="light">
        <VStack as="main" className="admin-view" gap={5}>
          <VStack className="admin-content" gap={4}>
            <HStack className="admin-heading" justify="between" wrap="wrap" vAlign="end">
              <VStack gap={1}>
                <Text as="p" type="label" color="secondary">AUREVIA</Text>
                <Heading level={1}>Gestion de la boutique</Heading>
              </VStack>
              <Link href="/" color="inherit">Retour à la boutique</Link>
            </HStack>
            {!data ? (
              <HStack as="form" className="admin-login" gap={2} onSubmit={loadData}>
                <TextInput
                  label="Jeton d’administration"
                  type="password"
                  value={token}
                  onChange={setToken}
                  isRequired
                />
                <Button label="Ouvrir la gestion" variant="primary" type="submit" isLoading={isLoading} />
              </HStack>
            ) : (
              <>
                <HStack className="admin-section-heading" justify="between" wrap="wrap" vAlign="center">
                  <Heading level={2}>Stocks</Heading>
                  <TextInput
                    label="Rechercher un produit"
                    type="search"
                    value={search}
                    onChange={setSearch}
                    placeholder="Nom ou référence"
                  />
                </HStack>
                <VStack as="ul" className="admin-product-list" gap={2}>
                  {visibleProducts.map((product) => (
                    <HStack as="li" key={product.id} className="admin-product-row" gap={3} wrap="wrap" vAlign="center">
                      <VStack className="admin-product-copy" gap={1}>
                        <Text as="p" weight="semibold">{product.name}</Text>
                        <Text as="p" type="supporting" color="secondary">
                          {product.sku || product.id} · {formatPrice(product.price)}
                        </Text>
                      </VStack>
                      <TextInput
                        label={`Stock de ${product.name}`}
                        type="text"
                        inputMode="numeric"
                        value={stockValues[product.id] ?? '0'}
                        onChange={(value) => setStockValues((current) => ({...current, [product.id]: value}))}
                      />
                      <Button
                        label="Enregistrer"
                        variant="secondary"
                        isLoading={savingProductId === product.id}
                        isDisabled={savingProductId !== '' && savingProductId !== product.id}
                        onClick={() => void saveStock(product)}
                      />
                    </HStack>
                  ))}
                </VStack>
                <VStack gap={3}>
                  <HStack className="admin-section-heading" justify="between" wrap="wrap" vAlign="center">
                    <Heading level={2}>Commandes récentes</Heading>
                    <Button label="Actualiser" variant="secondary" onClick={() => void loadData()} />
                  </HStack>
                  {data.orders.length === 0 ? (
                    <Text as="p" color="secondary">Aucune commande enregistrée.</Text>
                  ) : (
                    <VStack as="ul" className="admin-order-list" gap={2}>
                      {data.orders.map((order) => {
                        const address = order.shipping_details?.address;
                        return (
                          <VStack as="li" key={order.id} className="admin-order" gap={2}>
                            <HStack justify="between" wrap="wrap">
                              <Text as="p" weight="semibold">{order.customer_name || order.customer_email || order.id}</Text>
                              <Text as="p">{order.status.replaceAll('_', ' ')}</Text>
                            </HStack>
                            <Text as="p" type="supporting" color="secondary">
                              {order.customer_email || 'E-mail en attente'} · {new Date(order.created_at).toLocaleString('fr-FR')}
                            </Text>
                            {order.items.map((item, index) => (
                              <Text as="p" key={`${order.id}-${index}`} type="supporting">
                                {item.quantity} × {item.name} — {formatPrice(item.unitPriceCents / 100)}
                              </Text>
                            ))}
                            {address ? (
                              <Text as="p" type="supporting">
                                {[address.line1, address.line2, address.postal_code, address.city, address.country]
                                  .filter(Boolean).join(', ')}
                              </Text>
                            ) : null}
                            <Text as="p" weight="semibold">{formatPrice(order.total_cents / 100)}</Text>
                          </VStack>
                        );
                      })}
                    </VStack>
                  )}
                </VStack>
              </>
            )}
            {error ? <Text as="p" role="alert" className="error-text">{error}</Text> : null}
            {message ? <Text as="p" role="status">{message}</Text> : null}
          </VStack>
        </VStack>
      </Theme>
    </Theme>
  );
}

function App() {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<Category | 'all'>('all');
  const [sortBy, setSortBy] = useState('popular');
  const [cart, setCart] = useState<CartLine[]>(loadSavedCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set());
  const [feedback, setFeedback] = useState(() =>
    new URLSearchParams(window.location.search).get('checkout') === 'cancel'
      ? 'Paiement annulé. Votre panier est conservé.'
      : '',
  );
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [checkoutConfig, setCheckoutConfig] = useState<StoreConfig | null>(null);
  const [checkoutError, setCheckoutError] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  useEffect(() => {
    try {
      if (cart.length === 0) window.localStorage.removeItem(cartStorageKey);
      else window.localStorage.setItem(cartStorageKey, JSON.stringify(cart));
    } catch (error) {
      console.warn('Could not persist the AUREVIA cart in this browser.', error);
    }
  }, [cart]);

  useEffect(() => {
    let active = true;
    fetch('/api/store-config.php')
      .then(async (response) => {
        if (!response.ok) throw new Error('Checkout setup is unavailable.');
        return (await response.json()) as StoreConfig;
      })
      .then((config) => {
        if (active) setCheckoutConfig(config);
      })
      .catch(() => {
        if (active) setCheckoutError('Le service de commande est temporairement indisponible.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const checkoutResult = query.get('checkout');
    const sessionId = query.get('session_id');
    if (checkoutResult === 'cancel') {
      window.history.replaceState({}, '', window.location.pathname + window.location.hash);
      return;
    }
    if (checkoutResult !== 'success' || !sessionId) return;

    let active = true;
    const checkOrder = async () => {
      try {
        for (let attempt = 0; attempt < 5; attempt += 1) {
          const response = await fetch(`/api/order-status.php?session_id=${encodeURIComponent(sessionId)}`);
          const result = (await response.json()) as {status?: string; error?: string};
          if (!response.ok) throw new Error(result.error ?? 'Le statut de la commande est indisponible.');
          if (!active) return;
          if (result.status === 'paid') {
            setCart([]);
            setFeedback('Paiement confirmé. Votre commande AUREVIA est enregistrée.');
            break;
          }
          if (result.status === 'paid_needs_review') {
            setFeedback('Paiement reçu. Le service client vérifie la disponibilité de votre commande.');
            break;
          }
          if (result.status === 'payment_failed' || result.status === 'expired') {
            setFeedback('Le paiement n’a pas abouti. Vous pouvez réessayer depuis votre panier.');
            break;
          }
          if (attempt === 4) {
            setFeedback('Paiement en cours de confirmation. Actualisez cette page dans quelques instants.');
            break;
          }
          await new Promise((resolve) => window.setTimeout(resolve, 1200));
        }
      } catch (error) {
        if (active) {
          setFeedback(error instanceof Error ? error.message : 'Le statut de la commande est indisponible.');
        }
      } finally {
        if (active) {
          window.history.replaceState({}, '', window.location.pathname + window.location.hash);
        }
      }
    };
    void checkOrder();
    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('fr-FR');
    const visibleProducts = products.filter((product) => {
      const matchesCategory = activeCategory === 'all' || product.category === activeCategory;
      const searchContent = `${product.brand} ${product.name} ${product.description} ${categoryNames[product.category]}`;
      return matchesCategory && searchContent.toLocaleLowerCase('fr-FR').includes(query);
    });

    return [...visibleProducts].sort((a, b) => {
      if (sortBy === 'price-ascending') return a.price - b.price;
      if (sortBy === 'price-descending') return b.price - a.price;
      if (sortBy === 'newest') return Number(Boolean(b.isNew)) - Number(Boolean(a.isNew));
      return b.popularity - a.popularity;
    });
  }, [activeCategory, search, sortBy]);

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  useEffect(() => {
    if (!cartOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [cartOpen]);

  const addToCart = (productId: string) => {
    const product = products.find((item) => item.id === productId);
    if (!product) return;
    const existing = cart.find((line) => line.productId === productId);
    if (existing && existing.quantity >= 10) {
      setFeedback('La quantité maximale par produit est de 10.');
      return;
    }
    setCart((current) => {
      return current.some((line) => line.productId === productId)
        ? current.map((line) =>
            line.productId === productId ? {...line, quantity: line.quantity + 1} : line,
          )
        : [...current, {productId, quantity: 1}];
    });
    setFeedback(`${product.name} ajouté au panier.`);
  };

  const updateQuantity = (productId: string, delta: number) => {
    const line = cart.find((item) => item.productId === productId);
    if (delta > 0 && line && line.quantity >= 10) {
      setFeedback('La quantité maximale par produit est de 10.');
      return;
    }
    setCart((current) =>
      current
        .map((line) =>
          line.productId === productId ? {...line, quantity: line.quantity + delta} : line,
        )
        .filter((line) => line.quantity > 0),
    );
  };

  const toggleFavorite = (productId: string) => {
    setFavorites((current) => {
      const next = new Set(current);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const handleNewsletter = (event: FormEvent<HTMLElement>) => {
    event.preventDefault();
    if (!newsletterEmail.trim()) {
      setFeedback('Renseignez votre adresse e-mail pour continuer.');
      return;
    }
    setFeedback('Inscription de démonstration : le service newsletter reste à connecter.');
    setNewsletterEmail('');
  };

  const handleCheckout = async ({email, termsAccepted}: CheckoutDetails) => {
    setIsCheckingOut(true);
    setCheckoutError('');
    try {
      const response = await fetch('/api/create-checkout-session.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          email,
          termsAccepted,
          items: cart.map((line) => ({productId: line.productId, quantity: line.quantity})),
        }),
      });
      const result = (await response.json()) as {checkoutUrl?: string; error?: string};
      if (!response.ok || !result.checkoutUrl) {
        throw new Error(result.error ?? 'Le paiement n’a pas pu être préparé.');
      }
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Le paiement n’a pas pu être préparé.');
      setIsCheckingOut(false);
    }
  };

  const selectCategory = (category: Category | 'all') => {
    setActiveCategory(category);
    document.getElementById('catalogue')?.scrollIntoView({behavior: 'smooth'});
  };

  return (
    <Theme theme={themes.neutral} mode="light">
      <Theme theme={aureviaTheme} mode="light">
        <AppShell
        height="auto"
        contentPadding={0}
        variant="surface"
        topNav={
          <StoreHeader
            cartCount={cartCount}
            onCartOpen={() => setCartOpen(true)}
            search={search}
            onSearchChange={setSearch}
            onAccountClick={() => setFeedback('Espace client à configurer avec la boutique.')}
          />
        }
      >
        <VStack as="section" gap={0} className="storefront">
          <HStack as="aside" className="demo-notice" justify="center" role="note">
            {checkoutConfig?.checkoutAvailable
              ? 'Boutique AUREVIA — paiement sécurisé hébergé par Stripe.'
              : 'Boutique AUREVIA — ouverture des commandes après configuration du stock et des informations obligatoires.'}
          </HStack>

          <VStack as="section" className="hero" id="accueil" gap={0}>
            <VStack className="hero-copy" gap={4}>
              <p className="hero-kicker">
                L’équipement de la maison, choisi avec soin
              </p>
              <Heading level={1} textWrap="balance">
                L’excellence au cœur de votre maison.
              </Heading>
              <p className="hero-intro">
                Des appareils bien pensés pour libérer du temps et rendre chaque pièce plus agréable.
              </p>
              <HStack gap={2} wrap="wrap">
                <Button
                  label="Découvrir la collection"
                  variant="primary"
                  href="#univers"
                  endContent={<Icon icon={ArrowRightIcon} size="sm" color="inherit" />}
                />
                <HStack className="hero-secondary-link">
                  <Link href="#catalogue" color="inherit">
                    Explorer les meilleures ventes
                  </Link>
                </HStack>
              </HStack>
              <p className="hero-footnote">
                Une boutique française en préparation, dédiée au confort de la maison.
              </p>
            </VStack>
            <VStack as="figure" className="hero-visual" gap={0}>
              <img
                src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=90"
                alt="Salon lumineux et contemporain, au cœur d’une maison confortable"
                fetchPriority="high"
              />
              <HStack as="figcaption" className="hero-caption" gap={2} vAlign="center">
                <hr className="caption-rule" aria-hidden="true" />
                Des solutions pensées pour le quotidien
              </HStack>
            </VStack>
          </VStack>

          <VStack as="section" id="univers" className="content-section" gap={4}>
            <HStack className="section-heading" justify="between" vAlign="end" wrap="wrap">
              <VStack gap={1}>
                <Text as="p" type="label" color="secondary">
                  Les univers AUREVIA
                </Text>
                <Heading level={2}>Une maison plus simple, pièce après pièce.</Heading>
              </VStack>
              <Text as="p" color="secondary">
                Des essentiels pour nettoyer, cuisiner et mieux habiter.
              </Text>
            </HStack>
            <VStack as="ul" className="category-grid" gap={3}>
              {categoryCards.map((category) => (
                <li key={category.id}>
                  <button
                    type="button"
                    className="category-card"
                    onClick={() => selectCategory(category.id)}
                  >
                    <img src={category.image} alt="" loading="lazy" />
                    <VStack className="category-card-copy" gap={1}>
                      <Heading level={3}>{category.title}</Heading>
                      <Text as="p">{category.copy}</Text>
                    </VStack>
                    <Icon icon={ArrowRightIcon} size="sm" color="inherit" />
                  </button>
                </li>
              ))}
            </VStack>
          </VStack>

          <VStack as="section" id="catalogue" className="content-section catalogue-section" gap={4}>
            <HStack className="section-heading" justify="between" vAlign="end" wrap="wrap">
              <VStack gap={1}>
                <Text as="p" type="label" color="secondary">
                  À retrouver chez AUREVIA
                </Text>
                <Heading level={2}>Les essentiels de la maison</Heading>
              </VStack>
              <label className="sort-control">
                Trier par
                <select
                  aria-label="Trier les produits"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="popular">Les plus appréciés</option>
                  <option value="newest">Nouveautés</option>
                  <option value="price-ascending">Prix croissant</option>
                  <option value="price-descending">Prix décroissant</option>
                </select>
              </label>
            </HStack>
            <HStack as="nav" className="filter-list" gap={2} wrap="wrap" aria-label="Filtrer par univers">
              <button
                type="button"
                className={activeCategory === 'all' ? 'filter-chip is-active' : 'filter-chip'}
                aria-pressed={activeCategory === 'all'}
                onClick={() => setActiveCategory('all')}
              >
                Tout voir
              </button>
              {categoryCards.map((category) => (
                <button
                  type="button"
                  key={category.id}
                  className={activeCategory === category.id ? 'filter-chip is-active' : 'filter-chip'}
                  aria-pressed={activeCategory === category.id}
                  onClick={() => setActiveCategory(category.id)}
                >
                  {category.title}
                </button>
              ))}
            </HStack>
            {filteredProducts.length > 0 ? (
              <VStack as="ul" className="product-grid" gap={3}>
                {filteredProducts.map((product) => (
                  <li key={product.id}>
                    <ProductCard
                      product={product}
                      isFavorite={favorites.has(product.id)}
                      onFavorite={() => toggleFavorite(product.id)}
                      onAdd={() => addToCart(product.id)}
                    />
                  </li>
                ))}
              </VStack>
            ) : (
              <VStack className="empty-results" gap={2}>
                <Heading level={3}>Aucun produit ne correspond à cette recherche.</Heading>
                <Text as="p" color="secondary">
                  Essayez une autre marque ou un autre univers.
                </Text>
                <Button
                  label="Effacer les filtres"
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setActiveCategory('all');
                  }}
                />
              </VStack>
            )}
            <p className="catalogue-disclaimer">
              Les disponibilités sont confirmées au moment de la commande. Les visuels du catalogue sont
              illustratifs.
            </p>
          </VStack>

          <VStack as="section" id="marques" className="content-section brand-section" gap={3}>
            <VStack gap={1}>
              <Text as="p" type="label" color="secondary">
                Un choix de références
              </Text>
              <Heading level={2}>Les marques que vous recherchez.</Heading>
            </VStack>
            <VStack as="ul" className="brand-list" gap={2}>
              {brandNames.map((brand) => (
                <li key={brand}>{brand}</li>
              ))}
            </VStack>
            <Text as="p" type="supporting" color="secondary">
              Les marques citées restent la propriété de leurs titulaires. AUREVIA ne revendique aucune
              affiliation ni partenariat officiel non autorisé.
            </Text>
          </VStack>

          <HStack as="section" className="service-strip" gap={3} wrap="wrap">
            <VStack as="article" gap={1}>
              <Text as="p" type="label">
                France métropolitaine
              </Text>
              <Text as="p" color="secondary">
                Marché de lancement prévu par AUREVIA.
              </Text>
            </VStack>
            <VStack as="article" gap={1}>
              <Text as="p" type="label">
                Informations fiables
              </Text>
              <Text as="p" color="secondary">
                Stocks et délais affichés après synchronisation fournisseur.
              </Text>
            </VStack>
            <VStack as="article" gap={1}>
              <Text as="p" type="label">
                Service client
              </Text>
              <Text as="p" color="secondary">
                Contact direct pour vos questions et demandes.
              </Text>
            </VStack>
          </HStack>

          <VStack as="section" className="newsletter-section" gap={3}>
            <VStack gap={1}>
              <Text as="p" type="label">
                La lettre AUREVIA
              </Text>
              <Heading level={2}>Recevez nos actualités maison.</Heading>
              <Text as="p">
                Les nouveautés de la sélection AUREVIA.
              </Text>
            </VStack>
            <HStack as="form" className="newsletter-form" gap={2} onSubmit={handleNewsletter}>
              <TextInput
                label="Votre adresse e-mail"
                type="email"
                value={newsletterEmail}
                onChange={setNewsletterEmail}
                placeholder="nom@exemple.fr"
                isRequired
              />
              <Button label="M’inscrire" variant="primary" type="submit" />
            </HStack>
          </VStack>

          <VStack as="footer" id="contact" className="site-footer" gap={4}>
            <HStack className="footer-main" gap={5} wrap="wrap">
              <VStack className="footer-brand" gap={2}>
                <BrandLogo />
                <Text as="p" color="secondary">
                  L’excellence au cœur de votre maison.
                </Text>
              </VStack>
              <VStack as="section" className="footer-column" gap={2}>
                <Text as="p" type="label">
                  AUREVIA
                </Text>
                <Link href="#univers" color="inherit">Nos univers</Link>
                <Link href="#marques" color="inherit">Nos marques</Link>
              </VStack>
              <VStack as="section" className="footer-column" gap={2}>
                <Text as="p" type="label">
                  Nous contacter
                </Text>
                <Link href="mailto:aurevia489@gmail.com" color="inherit">aurevia489@gmail.com</Link>
                <Link href="tel:+33759069778" color="inherit">+33 7 59 06 97 78</Link>
                <Text as="p" color="secondary">
                  34 avenue Anatole France, 93600 Aulnay-sous-Bois
                </Text>
              </VStack>
              <VStack as="section" className="footer-column" gap={2}>
                <Text as="p" type="label">
                  Avant la mise en ligne
                </Text>
                <Text as="p" color="secondary">
                  CGV, mentions légales, confidentialité, cookies, livraison et retours à rédiger et valider.
                </Text>
                <Text as="p" color="secondary">
                  Le compte Stripe, les stocks, les frais de livraison et les informations légales doivent
                  être configurés avant l’ouverture des commandes.
                </Text>
              </VStack>
            </HStack>
            <HStack className="footer-bottom" justify="between" wrap="wrap">
              <Text as="p" type="supporting">
                © AUREVIA — Boutique en ligne.
              </Text>
              <Text as="p" type="supporting">
                Les marques appartiennent à leurs propriétaires respectifs.
              </Text>
            </HStack>
          </VStack>
        </VStack>
        {feedback ? (
          <HStack className="feedback-message" role="status" aria-live="polite" gap={2}>
            <Text as="p">{feedback}</Text>
            <button type="button" aria-label="Fermer le message" onClick={() => setFeedback('')}>
              <Icon icon={XMarkIcon} size="sm" color="inherit" />
            </button>
          </HStack>
        ) : null}
        {cartOpen ? (
          <CartDrawer
            cart={cart}
            checkoutConfig={checkoutConfig}
            checkoutError={checkoutError}
            isCheckingOut={isCheckingOut}
            onClose={() => setCartOpen(false)}
            onQuantityChange={updateQuantity}
            onRemove={(productId) =>
              setCart((current) => current.filter((line) => line.productId !== productId))
            }
            onCheckout={handleCheckout}
          />
        ) : null}
        </AppShell>
      </Theme>
    </Theme>
  );
}

function EntryPoint() {
  return window.location.pathname === '/admin' ? <AdminDashboard /> : <App />;
}

export default EntryPoint;
