# School guides and assistants

## Olivia, the entrance assistant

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

## Aisha, the classroom guide

`teacher.glb` is adapted from [Aisha Formal in Avatar Studio](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models/aisha_formal.glb).
The same conversion script identifies her as `Business_Female_01` in the
Microsoft Rocketbox Avatar Library. The model keeps the adult skeleton,
head, hair, tee, exposed skin, trousers, shoes and 14 facial expressions.
The WebP textures were resized and deduplicated. Unused outfits, animation
clips, vertex colours and tiny facial offsets were removed. The tee hem
was adjusted for sitting. The classroom poses the skeleton and fingers at
runtime to reach each cylinder.

## Ella, the elementary guide

`ella.glb` is adapted from [Emma Casual in Avatar Studio](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models/emma_casual.glb).
The conversion script identifies her as `Female_Adult_01` in the Microsoft
Rocketbox Avatar Library. The model retains the original blonde ponytail.

## Clara, the garden assistant

`clara.glb` is adapted from [Hannah Casual in Avatar Studio](https://github.com/memoriesrohit/avatar-studio/blob/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models/hannah_casual.glb).
The conversion script identifies her as `Female_Adult_17` in the Microsoft
Rocketbox Avatar Library. Clara’s long blonde hair combines a refitted
version of Olivia’s hair mesh and skin weights with a new lock draped
over one shoulder. The fine strands use Ella’s hair texture.

Ella and Clara use the same standing wardrobe, facial controls, Idle and
Wave clips, clothing adjustments and WebP texture optimizations as Olivia.
Clara also retains the Think clip. The root positions, thigh rotations and
ankle rotations in Wave and Think were aligned with the idle stance to
reduce foot sliding.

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
