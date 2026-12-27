import { ArrowUpRight, Github } from "lucide-react";
import "./ProjectLink.css";

export default function ProjectLink() {
  return (
    <a
      className="project-link"
      href="https://github.com/mrueda/montessori-virtual-room"
      target="_blank"
      rel="noopener noreferrer"
    >
      <Github size={19} aria-hidden="true" />
      Open source on GitHub
      <ArrowUpRight size={17} aria-hidden="true" />
    </a>
  );
}
