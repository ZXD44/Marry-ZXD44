execute unless entity @r[tag=marry-zx] if entity @r run scriptevent zx:setup_world
execute as @a[tag=!marry-zx] at @s run clear @s
execute as @a[tag=!marry-zx] at @s run playsound note.pling @s ~~~ 1 1.98
execute as @a[tag=!marry-zx] at @s run tellraw @s {"rawtext":[{"text":"§eยินดีต้อนรับสู่ระบบแต่งงาน เครดิต ZirconX! พิมพ์ §a/zx:marry§e เพื่อเริ่มต้นใช้งาน!"}]}
execute as @a[tag=!marry-zx] at @s run gamerule commandblockoutput false
execute as @a[tag=!marry-zx] at @s run gamerule sendcommandfeedback false
execute as @a[tag=!marry-zx] at @s unless entity @r[tag=marry-zx] run weather clear
execute as @a[tag=!marry-zx] at @s unless entity @r[tag=marry-zx] run time set 0
tag @a add marry-zx
