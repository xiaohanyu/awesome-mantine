import { Hero } from '@/components/hero';
import { List } from '@/components/list';
import { News } from '@/components/news';
import { Shelf } from '@/components/shelf';
import { Footer, Suggest } from '@/components/suggest';

export default function Page() {
  return (
    <>
      <a href="#list" className="skip">
        Skip to the list
      </a>
      <Hero />
      <main>
        <Shelf />
        <News />
        <List />
        <Suggest />
      </main>
      <Footer />
    </>
  );
}
