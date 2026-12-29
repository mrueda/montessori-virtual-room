# Montessori Virtual Room architecture

The school is a public static application built with React, TypeScript, Vite, and Three.js. Both views use the same material IDs, activity models, and educational content. A visitor can enter without an account.

## Two ways to work

`src/main.tsx` picks the entry point before importing a view. A new visitor arrives at the school entrance. The browser remembers an explicit view choice. A direct link takes precedence.

| Link relative to the deployment base        | Destination                                |
| ------------------------------------------- | ------------------------------------------ |
| `?age=3-6y`                                 | Children’s House in the 3D school          |
| `?age=3-6y&demo=pink-tower`                 | Aisha’s guided presentation                |
| `walkthrough/?age=3-6y&activity=pink-tower` | Hands-on work on the mat                   |
| `#/room/3-6y`                               | 2D collection with area filters            |
| `#/material/pink-tower?age=3-6y`            | Material information and parent notes      |
| `#/activity/pink-tower?age=3-6y`            | Lightweight activity with a moving example |

The 2D collection works without WebGL. It loads React activities on demand. The 3D school keeps one renderer across the entrance, hallway, six age environments, and yard. Each scene releases its own resources on exit. The tour host stays mounted while a room changes. Shared textures belong to the renderer.

## Code map

| Location                                                                   | Responsibility                                                                              |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `src/domain/`                                                              | Material, room, activity, and progress types                                                |
| `src/content/materials.ts` and `src/content/en/environments.ts`            | Room membership and material metadata                                                       |
| `src/content/en/`                                                          | Editable copy, parent notes, prompts, lesson scripts, transcripts, and narration references |
| `src/activities/<id>/`                                                     | Reducer, completion rule, and 2D view                                                       |
| `src/activities/shared/`                                                   | Examples, feedback, and local arrangements                                                  |
| `walkthrough/school/` and `walkthrough/interior/`                          | Building, fixtures, location rules, bodies, and movement                                    |
| `walkthrough/tour/`                                                        | Routes, camera, dialogue, and timing                                                        |
| `walkthrough/people/`                                                      | Character assignment, animation, and demonstrations                                         |
| `walkthrough/explore.ts`, `walkthrough/table.ts`, and `walkthrough/bench/` | Pink Tower mat, physical trays, and focused worktables                                      |
| `public/`                                                                  | Local models, books, recordings, illustrations, panoramic views, and license notices        |

## Add a classroom material

1. Give it a stable `MaterialId`, add the catalogue entry, and record its age placements. Keep sources and editorial status in `src/content/authenticity.ts`. Check the placement with an educator.
2. Start with `src/activities/pink-tower/model.ts` for the pattern. Model the material’s own actions and error cues. A misplaced cube can stay in the tower for the visitor to notice and correct.
3. Implement `ActivityDefinition<State, Action>` in the activity directory. Register its lazy launcher in `src/activities/registry.tsx`. Provide pointer and keyboard controls, reset, an optional check, and an independent captioned example. Use the existing reducer for each movement.
4. Add the material to the 3D room and choose the surface that matches the work. Use `walkthrough/bench/lesson.ts` for a new bench exercise or dedicated interactions for physical gestures such as pouring. Reuse the model and keep visual meshes separate from completion rules.
5. Add the presentation in `src/content/en/presentations.ts` or `materialLessons.ts`, then build its demonstration in `walkthrough/people/`. When a second age group has the same material, bind the presentation to that room’s guide. Check the narration, captions, and hand positions at the start, on seek, and at the end.
6. Verify both interfaces with `npm test` and the relevant production browser checks in [development](development.md).

## Arrangements and timing

State belongs to the material. The 2D host and 3D surface use the same versioned storage key. They write changed work locally, flush pending changes when leaving, and restore safe positions such as an upright pitcher. Bump the version in `src/activities/shared/materialSession.ts` when the saved shape changes. Blocked storage limits persistence to the current page. Progress events are local to the application.

A worked example or lesson owns a fresh arrangement. Pausing, replaying, or closing it preserves the learner’s work. During spoken demonstrations the audio position drives movement. Captioned silent playback has its own clock. Facial cues are generated from the local recordings. The tour uses a single stride clock for footsteps and animation, with foot placements matched to the physical stairs.

## Content and assets

Use generic Montessori material names, original explanations, and replaceable assets. Preserve licenses in the repository and credit contributors in About. The character sources are documented in [the model notes](../public/guide/source.md). Review educational drafts independently of software tests.

The twenty classroom materials are counted once each across all placements. Outdoor activities, the Nido introduction, and the adolescent projects are separate. The adolescent simulations use illustrative measurements, simplified models, and compressed time. They are examples of community work, with no claim of a standardized Montessori presentation.

Editorial background for the adolescent projects includes [AMI on the adolescent environment](https://montessori-ami.org/trainingvoices/environment-prepared-adolescent), [plant responses](https://openstax.org/books/biology-ap-courses/pages/23-6-plant-sensory-systems-and-responses), [soil texture](https://hgic.clemson.edu/factsheet/soil-texture-analysis-the-jar-test/), [land-based study](https://msmv.org/learning/adolescents), [garden infrastructure](https://mercymontessori.org/learning/farmessori/) and [student enterprise](https://hershey-montessori.org/programs/microeconomy-adolescent-community/).
