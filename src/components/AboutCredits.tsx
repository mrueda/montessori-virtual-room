import { classroomGuides } from "../content/en/presentations";
import { books } from "../activities/library/books";
import { ChevronDown } from "lucide-react";
import "./AboutCredits.css";

const base = import.meta.env.BASE_URL;

function CreditLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default function AboutCredits() {
  return (
    <details
      className="about-credits"
      onToggle={({ currentTarget }) => {
        if (currentTarget.open)
          currentTarget.scrollIntoView({ block: "nearest" });
      }}
    >
      <summary>
        About &amp; credits
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      <dl>
        <div>
          <dt>Montessori Virtual Room</dt>
          <dd>
            A free resource for families and educators, co-developed by{" "}
            <CreditLink href="https://github.com/mrueda">
              Manuel Rueda
            </CreditLink>{" "}
            and{" "}
            <CreditLink href="https://github.com/leo-rueda">
              Leo Rueda
            </CreditLink>
            .{" "}
            <CreditLink href="https://github.com/mrueda/montessori-virtual-room/blob/main/LICENSE">
              MIT license
            </CreditLink>
          </dd>
        </div>
        <div>
          <dt>Guides and assistants</dt>
          <dd>
            Our fictional team includes Clara at the entrance, Sofia from{" "}
            {classroomGuides.Sofia.home} in Nido, Mia from{" "}
            {classroomGuides.Mia.home} in Infant Community, Aisha in Children’s
            House, Ella in Lower Elementary, Anna from{" "}
            {classroomGuides.Anna.home} in Upper Elementary, and guide Luca and
            teacher Olivia in the adolescent community.
          </dd>
          <dd>
            Character models and animations are adapted from{" "}
            <CreditLink href="https://github.com/memoriesrohit/avatar-studio">
              Avatar Studio
            </CreditLink>{" "}
            by Rohit Biradar (@memoriesrohit), based on the{" "}
            <CreditLink href="https://github.com/microsoft/Microsoft-Rocketbox">
              Microsoft Rocketbox Avatar Library
            </CreditLink>
            .
          </dd>
          <dd className="model-notices">
            <CreditLink href={base + "guide/source.md"}>
              Model sources
            </CreditLink>
            <CreditLink href={base + "guide/LICENSE.txt"}>
              Avatar Studio MIT license
            </CreditLink>
            <CreditLink href={base + "guide/THIRD_PARTY_NOTICES.md"}>
              Rocketbox MIT notice
            </CreditLink>
          </dd>
        </div>
        <div>
          <dt>Voices and sounds</dt>
          <dd>
            Narration uses{" "}
            <CreditLink href="https://huggingface.co/hexgrad/Kokoro-82M">
              Kokoro
            </CreditLink>{" "}
            (Apache 2.0) via{" "}
            <CreditLink href="https://github.com/thewh1teagle/kokoro-onnx">
              kokoro-onnx
            </CreditLink>{" "}
            (MIT). Garden sounds are excerpts from{" "}
            <CreditLink href="https://commons.wikimedia.org/wiki/File:Birds_chirping_in_a_garden.ogg">
              Birds chirping in a garden
            </CreditLink>{" "}
            by Akum20 (
            <CreditLink href={base + "audio/garden.txt"}>CC0</CreditLink>).
          </dd>
          <dd>
            Door recordings by{" "}
            <CreditLink href="https://freesound.org/people/Sadiquecat/sounds/801839/">
              Sadiquecat
            </CreditLink>{" "}
            and{" "}
            <CreditLink href="https://freesound.org/people/Pfannkuchn/sounds/342873/">
              Pfannkuchn
            </CreditLink>{" "}
            (
            <CreditLink href={base + "audio/doors/credits.txt"}>CC0</CreditLink>
            ).
          </dd>
        </div>
        <div>
          <dt>Study library</dt>
          <dd>
            Public-domain stories from the{" "}
            <CreditLink href="https://github.com/standardebooks">
              Standard Ebooks
            </CreditLink>{" "}
            editions, with editorial contributions dedicated under{" "}
            <CreditLink href="https://creativecommons.org/publicdomain/zero/1.0/">
              CC0
            </CreditLink>
            . Chapter text has been reformatted for the reader.
          </dd>
          {books.map((book) => (
            <dd key={book.id}>
              <CreditLink href={book.source}>{book.title}</CreditLink> by{" "}
              {book.author}
            </dd>
          ))}
        </div>
        <div>
          <dt>Music room</dt>
          <dd>
            The opening phrase of Beethoven’s <i>Für Elise</i> follows{" "}
            <CreditLink href="https://commons.wikimedia.org/wiki/File:Beethoven_WoO_59_Erstausgabe.png">
              Ludwig Nohl’s 1867 first edition
            </CreditLink>
            . Twinkle, Twinkle uses the theme of{" "}
            <CreditLink href="https://imslp.org/wiki/Special:ReverseLookup/24784">
              Mozart’s Variations K. 265 (1878 edition)
            </CreditLink>
            . Ode to Joy comes from the finale of{" "}
            <CreditLink href="https://imslp.org/wiki/Special:ReverseLookup/516486">
              Beethoven’s Ninth Symphony (1864 edition)
            </CreditLink>
            . The piano synthesizes these short practice excerpts in your
            browser.
          </dd>
        </div>
        <div>
          <dt>Biology references</dt>
          <dd>
            <CreditLink href="https://www.nhlbi.nih.gov/health/heart/blood-flow">
              NHLBI on circulation
            </CreditLink>
            ,{" "}
            <CreditLink href="https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells">
              OpenStax Biology 2e on cell structure
            </CreditLink>{" "}
            and the National Human Genome Research Institute on{" "}
            <CreditLink href="https://www.genome.gov/genetics-glossary/Chromatin">
              chromatin
            </CreditLink>{" "}
            and the{" "}
            <CreditLink href="https://www.genome.gov/genetics-glossary/Double-Helix">
              double helix
            </CreditLink>
            .
          </dd>
        </div>
        <div>
          <dt>Map and lettering</dt>
          <dd>
            The puzzle map uses public domain outlines from{" "}
            <CreditLink href="https://github.com/nvkelso/natural-earth-vector">
              Natural Earth
            </CreditLink>
            . Typefaces are{" "}
            <CreditLink href="https://github.com/googlefonts/dm-fonts">
              DM Sans
            </CreditLink>{" "}
            and{" "}
            <CreditLink href="https://github.com/google/fonts/tree/main/ofl/librecaslondisplay">
              Libre Caslon Display
            </CreditLink>{" "}
            (
            <CreditLink href={base + "brand/DM-Sans-OFL.txt"}>
              SIL OFL 1.1
            </CreditLink>
            ).
          </dd>
        </div>
        <div>
          <dt>Open source tools</dt>
          <dd>
            <CreditLink href="https://github.com/react/react">React</CreditLink>
            ,{" "}
            <CreditLink href="https://github.com/mrdoob/three.js">
              Three.js
            </CreditLink>{" "}
            and{" "}
            <CreditLink href="https://github.com/vitejs/vite">Vite</CreditLink>{" "}
            (MIT), with icons by{" "}
            <CreditLink href="https://github.com/lucide-icons/lucide">
              Lucide
            </CreditLink>{" "}
            (ISC).
          </dd>
        </div>
      </dl>
    </details>
  );
}
