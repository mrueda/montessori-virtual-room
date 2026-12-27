# The school assistant and classroom guide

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

The [Avatar Studio MIT licence](LICENSE.txt) and
[Microsoft Rocketbox MIT notice](THIRD_PARTY_NOTICES.md) accompany both models.
