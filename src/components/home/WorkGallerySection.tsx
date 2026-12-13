import React from 'react';
import { Container } from '../common/Container';
import { Camera } from 'lucide-react';
import { getAssetUrl } from '../../utils/assetUrl';

interface GalleryPhoto {
  src: string;
  alt: string;
  label: string;
  caption: string;
}

/**
 * 5 Original Professional Packing & Moving Photos (all 5 displayed completely without cropping items)
 */
const featuredPackingPhotos: GalleryPhoto[] = [
  {
    src: '/images/shiftora-packing-red-stretch-wrap.jpg',
    alt: 'Household stools, decor pieces, and cartons tightly wrapped in red protective stretch film by Shiftora Logistics',
    label: 'Household Shifting',
    caption: 'Multi-layer red stretch-film wrapping for household stools and fragile cartons',
  },
  {
    src: '/images/shiftora-household-furniture-wrapping.jpg',
    alt: 'Round dining table, wooden cabinets, and living room furniture securely wrapped in red stretch film and corrugated sheets for home relocation',
    label: 'Furniture Packing',
    caption: 'Full-coverage corrugated sheet and stretch-wrap protection for home furniture',
  },
  {
    src: '/images/shiftora-wardrobe-bubble-cardboard-packing.jpg',
    alt: 'Tall wooden wardrobes, glass display cabinet, and shelving units packed with bubble wrap, corrugated cardboard, and stretch film by Shiftora Logistics',
    label: 'Professional Packing Services',
    caption: 'Bubble-wrap, cardboard sheeting, and stretch-film shielding for tall wardrobes and glass units',
  },
  {
    src: '/images/shiftora-appliance-electronic-packing.jpg',
    alt: 'Household appliances, electronic devices, and stacked cartons wrapped in protective foam, cardboard, and stretch wrap ready for safe moving',
    label: 'Appliance & Carton Packing',
    caption: 'Cushioned multi-layer packing for appliances, electronics, and household cartons',
  },
  {
    src: '/images/shiftora-multi-layer-packing-setup.jpg',
    alt: 'Complete residential and office packing setup featuring wrapped cabinets, counters, and heavy furniture units prepared for transit across Delhi NCR',
    label: 'Packing & Moving Services',
    caption: 'Organized full-room packing setup prepared for damage-free loading and transit',
  },
];

/**
 * Additional operational loading & freight transport photos
 */
const transportWorkPhotos: GalleryPhoto[] = [
  {
    src: '/images/loaded-moving-truck.jpg',
    alt: 'Shiftora Logistics transport truck loaded with household cartons ready for dispatch',
    label: 'Household Relocation',
    caption: 'Loaded household goods container truck ready for safe dispatch',
  },
  {
    src: '/images/container-shipment-boxes.jpg',
    alt: 'Labelled cartons packed uniformly inside a Shiftora Logistics shipping container',
    label: 'Container Loading',
    caption: 'Systematic carton stacking inside a closed transport container',
  },
  {
    src: '/images/container-palletized-cargo.jpg',
    alt: 'Palletized cargo secured inside a Shiftora Logistics freight container',
    label: 'Palletized Cargo',
    caption: 'Secured palletized freight cargo ready for highway transit',
  },
  {
    src: '/images/organized-shipping-cartons.jpg',
    alt: 'Organized shipping cartons stacked neatly for transit across Delhi, Gurgaon, Faridabad, and Noida',
    label: 'Organized Packing',
    caption: 'Uniformly stacked shipping bundles prepared for delivery',
  },
  {
    src: '/images/warehouse-carton-shipment.jpg',
    alt: 'Bulk cartons awaiting shipment at Shiftora Logistics warehouse facility',
    label: 'Warehouse Storage',
    caption: 'Wrapped furniture panels and cartons organized inside closed container',
  },
  {
    src: '/images/truck-loaded-with-cartons.jpg',
    alt: 'Truck loaded with cartons and wrapped furniture secured for intercity transport',
    label: 'Intercity Transport',
    caption: 'Wrapped furniture and sealed cartons loaded for door-to-door shifting',
  },
];

export const WorkGallerySection: React.FC = () => (
  <section
    id="our-work"
    className="py-20 bg-[#081426] border-y border-white/8"
    aria-labelledby="work-gallery-heading"
  >
    <Container>
      {/* Section header */}
      <div className="max-w-3xl mx-auto text-center mb-14">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF641A]/12 border border-[#FF641A]/25 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#FF641A]">
          <Camera className="w-3.5 h-3.5" />
          Our Work &amp; Packing Gallery
        </span>
        <h2
          id="work-gallery-heading"
          className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
        >
          Careful Packing.{' '}
          <span className="text-[#FF641A]">Organized Transport.</span>
        </h2>
        <p className="mt-3 text-white/65 leading-relaxed max-w-2xl mx-auto">
          Original photos of our multi-layer furniture wrapping, household shifting, and safe
          packing operations across Delhi, Gurgaon, Faridabad, and Noida.
        </p>
      </div>

      {/* Featured 5 Original Packing Photos (Full frame visible, zero cropping of packed items) */}
      <div className="mb-14">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-6">
          <h3 className="text-lg sm:text-xl font-bold text-white">
            Professional Packing &amp; Wrapping Showcase
          </h3>
          <span className="text-xs font-semibold text-orange-300 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
            Multi-Layer Stretch Film, Bubble Wrap &amp; Corrugated Protection
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredPackingPhotos.map((photo, index) => (
            <figure
              key={photo.src}
              className={`group flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#060e1b] shadow-lg hover:border-[#FF641A]/50 transition-all duration-300 ${
                index === 4 ? 'sm:col-span-2 lg:col-span-2' : ''
              }`}
            >
              <div className="relative w-full h-72 sm:h-80 bg-[#050b16] flex items-center justify-center p-2 overflow-hidden">
                <img
                  src={getAssetUrl(photo.src)}
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                  className="max-w-full max-h-full w-auto h-full object-contain rounded-lg transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <figcaption className="px-4 py-3.5 border-t border-white/10 bg-[#0a182d] flex flex-col gap-1">
                <span className="inline-block w-fit text-[11px] font-bold uppercase tracking-wider text-white bg-[#FF641A] px-2.5 py-0.5 rounded">
                  {photo.label}
                </span>
                <p className="text-xs text-white/80 leading-relaxed mt-1">{photo.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      {/* Operational Loading & Transport Photos */}
      <div>
        <h3 className="text-lg sm:text-xl font-bold text-white mb-6">
          Container Loading &amp; Transit Operations
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {transportWorkPhotos.map((photo) => (
            <figure
              key={photo.src}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-lg hover:border-[#FF641A]/40 transition-all duration-300"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={getAssetUrl(photo.src)}
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <figcaption className="px-4 py-3 bg-[#0a182d] border-t border-white/10 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white/85">{photo.label}</span>
                <span className="text-[11px] text-[#FF641A] font-semibold">Shiftora Logistics</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      {/* Bottom note */}
      <p className="mt-10 text-center text-xs text-white/45 tracking-wide">
        All photos are from actual Shiftora Logistics packing, household shifting, and freight operations.
      </p>
    </Container>
  </section>
);
