tag @e[type=zx:distance_renderer] remove active
execute as @a[tag=!looking_close] at @s anchored eyes run tp @e[type=zx:distance_renderer, c=1] ^^^100

# Summon a new renderer
tag @a[tag=!looking_close] remove should_summon
execute as @a[tag=!looking_close] at @s anchored eyes positioned ^^^100 unless entity @e[type=zx:distance_renderer, c=1, r=5] run tag @s add should_summon
execute as @a[tag=!looking_close, tag=should_summon] at @s run summon zx:distance_renderer ^^^60
execute as @a[tag=!looking_close] at @s anchored eyes positioned ^^^100 run tag @e[type=zx:distance_renderer, c=1] add active

event entity @e[type=zx:distance_renderer, tag=!active] zx:despawn

function distance_renderer/distance_renderer2