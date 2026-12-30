# School guides and assistants

## Olivia, adolescent teacher

`guide.glb` is adapted from [Olivia Smart in Avatar Studio](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models/olivia_smart.glb).
The [conversion script](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/tools/rocketbox/build_all.sh)
identifies the character as `Female_Adult_15` from the
[Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox).

This preview keeps the head, hair, shirt, exposed skin, trousers and shoes.
It retains 14 facial expressions and the Idle and Wave animations. The wave
was aligned to the idle stance to keep both feet on the porch. The shirt
hem and waistband were refitted to avoid overlap during movement. Unused
animation tracks, vertex colours and tiny facial offsets were removed.
Embedded WebP textures were resized to 256–1024 pixels and deduplicated.
The application colours the clothing and animates the smile and blinks.

## Sofia, Mia and Anna

The fictional guides for Nido, Infant Community and Upper Elementary share the
skeleton and Idle animation of the Ella model below.
Each uses a distinct head, hair and facial expressions from
[Avatar Studio](https://github.com/memoriesrohit/avatar-studio/tree/2fd9ec82fbe1613d40ae38aadcca3f410725f740).

- `sofia.glb` uses [Sophia Formal](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models/sophia_formal.glb) (Rocketbox `Business_Female_04`).
- `mia.glb` uses [Mia Smart](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models/mia_smart.glb) (Rocketbox `Female_Adult_05`).
- `anna.glb` uses [Mei Casual](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models/mei_casual.glb) (Rocketbox `Female_Adult_03`).

Sofia wears the tee and jeans from Hannah Casual, linked below. Mia wears
her original jacket and jeans, and Anna wears the original belted tunic.
The exported files include sparse facial expressions, three speech shapes
and resized WebP textures. The shoe surfaces are separated for ground
contact, with additional sole weights for Mia’s shoes.

## Aisha, the Children’s House guide

`teacher.glb` is adapted from [Aisha Formal in Avatar Studio](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models/aisha_formal.glb).
The same conversion script identifies her as `Business_Female_01` in the
Microsoft Rocketbox Avatar Library. The model keeps the adult skeleton,
head, hair, tee, exposed skin, trousers, shoes and 14 facial expressions.
The WebP textures were resized and deduplicated. Unused outfits, animation
clips, vertex colours and tiny facial offsets were removed. The tee hem
was adjusted for sitting. The classroom poses the skeleton and fingers at
runtime to reach each cylinder. The standing pose uses the same Idle clip as Ella.

## Ella, the elementary guide

`ella.glb` is adapted from [Emma Casual in Avatar Studio](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models/emma_casual.glb).
The conversion script identifies her as `Female_Adult_01` in the Microsoft
Rocketbox Avatar Library. The model retains the original blonde ponytail,
short-sleeved blouse and jeans.

## Luca, the adolescent guide

`luca.glb` is adapted from [Luca Smart in Avatar Studio](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models/luca_smart.glb).
The conversion script identifies him as `Male_Adult_11` in the Microsoft
Rocketbox Avatar Library. The model keeps the head, exposed skin, shirt,
trousers and shoes. The export retains the Idle animation, packs 17 facial
expressions as sparse vertex offsets and resizes the embedded WebP textures.
The school supplies the shirt and trouser colours and the speaking gesture.

## Clara, school assistant and tour host

`clara.glb` is adapted from [Hannah Casual in Avatar Studio](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models/hannah_casual.glb).
The conversion script identifies her as `Female_Adult_17` in the Microsoft
Rocketbox Avatar Library. Clara’s long blonde hair combines a refitted
version of Olivia’s hair mesh and skin weights with a new lock draped
over one shoulder. The fine strands use Ella’s hair texture.

Clara wears the pinstriped suit from Sophia Formal, linked above.
Ella and Clara use the same facial controls, Idle and Wave clips and WebP
texture optimizations as Olivia.
Clara also retains the Think clip. The root positions, thigh rotations and
ankle rotations in Wave and Think were aligned with the idle stance to
reduce foot sliding.

## School wardrobe

The classroom colours the original garment panels at runtime. The weave,
stitching, buttons and folds come from the models above. Clara has a camel
jacket, ivory top and dark trousers. Sofia wears olive and indigo, Mia
wears navy and stone, and Ella wears slate blue and espresso. Anna's
belted tunic sits over a cream knit. Aisha wears terracotta and olive,
Olivia wears deep green and taupe, and Luca wears a blue shirt with
navy trousers. The same palette is used for the demonstration cuffs.
The hems of Luca's shirt and the sleeves under Anna's tunic were fitted
to the existing skeletons.

## Animation and speech

The shared walking cycle and open-palm gesture come from the Avatar Studio
Walk and Talk clips in the models linked above. The app removes root travel,
aligns the stride to the floor and blends the upper body gesture into the standing
pose. The original pucker, funnel and stretch expressions are stored as sparse
offsets for each face. Loudness and frequency cues derived from the local
narration recordings drive facial expressions during playback.

## First-person demonstrations

`right-hand.glb` uses the right hand and forearm from Hannah Casual above.
The mesh was subdivided for close views, the skeleton reduced to 17 joints,
and the colour, normal and roughness textures cropped to the working area.
Hannah Casual and Aisha Formal use the same hand textures. The application
applies the original skin tint for each, adds a sleeve and poses the fingers.

The [Avatar Studio MIT licence](LICENSE.txt) and
[Microsoft Rocketbox MIT notice](THIRD_PARTY_NOTICES.md) accompany all models.
