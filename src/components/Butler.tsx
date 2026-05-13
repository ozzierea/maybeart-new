import Link from 'next/link';
import { FiArrowRight } from 'react-icons/fi';
import Button from '@/components/ui/Button';

const Butler = () => {
  return (
    <section className="w-full overflow-x-hidden px-2 sm:px-4">
      <div className="w-full border-2 border-red-500 rounded-2xl bg-dark-100/40 overflow-hidden mb-8">

        {/* IMAGE */}
        <div className="w-full bg-black">
          <img
            src="https://s1.ticketm.net/dam/a/8bc/6b6857d4-c27d-49aa-8b49-5f15d1a648bc_SOURCE"
            alt="John Butler"
            className="block w-full h-auto object-cover"
          />
        </div>

        {/* CONTENT */}
        <div className="w-full p-4 sm:p-6 lg:p-10 text-center">
          <h1 className="text-2xl sm:text-3xl md:text-5xl font-bold mb-4 leading-tight break-words">
            John Butler’s First Live Performance!!
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-gray-light mb-6 max-w-4xl mx-auto leading-relaxed break-words">
            In 1994 in Escondido, California, John Butler along with the band
            Vitamin played The Metaphor Cafe. A 4-track recording was made
            which contains 5 never-before-heard songs by John Butler and
            Ozzie Rea, and minutes of John&apos;s usual dialog in between songs.
            This cassette tape is available for you to bid on.
          </p>

          <Link
            href="/auction/auction-john-butler-first-live-performance-e823e8"
            className="inline-flex"
          >
            <Button variant="primary" size="lg">
              JOHN BUTLER AUCTION
              <FiArrowRight />
            </Button>
          </Link>
        </div>

      </div>
    </section>
  );
};

export default Butler;
