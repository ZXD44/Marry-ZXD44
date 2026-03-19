tag @e[type=zx:distance_renderer2] remove active
execute as @a[tag=!looking_close] at @s anchored eyes run tp @e[type=zx:distance_renderer2, c=1] ^^^165

# Summon a new renderer
tag @a[tag=!looking_close] remove should_summon2
execute as @a[tag=!looking_close] at @s anchored eyes positioned ^^^165 unless entity @e[type=zx:distance_renderer2, c=1, r=5] run tag @s add should_summon2
execute as @a[tag=!looking_close, tag=should_summon2] at @s run summon zx:distance_renderer2 ^^^60
execute as @a[tag=!looking_close] at @s anchored eyes positioned ^^^165 run tag @e[type=zx:distance_renderer2, c=1] add active

event entity @e[type=zx:distance_renderer2, tag=!active] zx:despawn