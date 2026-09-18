class_name RainyVillage
extends Node2D

const Draw := preload("res://scripts/core/Gfx.gd")
const HouseScript := preload("res://scripts/props/House.gd")
const TreeScript := preload("res://scripts/props/Tree.gd")
const BridgeScript := preload("res://scripts/props/Bridge.gd")
const WellScript := preload("res://scripts/props/Well.gd")
const NpcScript := preload("res://scripts/props/Npc.gd")
const ChestScript := preload("res://scripts/props/Chest.gd")
const DecorScript := preload("res://scripts/props/Decor.gd")

const WORLD := Rect2(0, 0, 3200, 2200)
const SPAWN := Vector2(1580, 1720)
const CABIN_DOOR := Vector2(720, 900)
const THREE_TREES := Vector2(2280, 740)
const DARK_GROVE := Vector2(2380, 640)
const BRIDGE := Vector2(1880, 1100)
const SQUARE := Vector2(1610, 1390)
const LAMP_SPOTS := [
	Vector2(1460, 1660),
	Vector2(1710, 1640),
	Vector2(1470, 1820),
	Vector2(1690, 1840),
	Vector2(1580, 1560),
]

signal used(id: String)

var mid: Node2D
var return_near_cabin := Vector2(740, 960)


func build() -> void:
	seed(11)
	_sky()
	_ground()
	_creek()
	_paths()
	mid = Node2D.new()
	mid.name = "Mid"
	mid.y_sort_enabled = true
	add_child(mid)
	_village()
	_nature()
	_clues()
	_people()
	_storm_lamps()
	_hunt()
	_foreground()


func _sky() -> void:
	var sky := Sprite2D.new()
	sky.centered = false
	sky.texture = Draw.night_sky()
	sky.position = Vector2(0, -80)
	sky.scale = Vector2(WORLD.size.x / 8.0, 520.0 / 128.0)
	sky.z_index = -40
	add_child(sky)
	var bg := ParallaxBackground.new()
	add_child(bg)
	var hills := ParallaxLayer.new()
	hills.motion_scale = Vector2(0.16, 0.12)
	bg.add_child(hills)
	for i in 8:
		var hill := Polygon2D.new()
		var x := -40 + i * 420
		hill.polygon = PackedVector2Array([
			Vector2(x, 420), Vector2(x + 260, 140), Vector2(x + 520, 420),
		])
		hill.color = Color(0.16, 0.24, 0.28, 0.92)
		hills.add_child(hill)
	var far := ParallaxLayer.new()
	far.motion_scale = Vector2(0.3, 0.22)
	bg.add_child(far)
	for i in 10:
		var sil := ColorRect.new()
		sil.color = Color(0.12, 0.16, 0.18, 0.78)
		sil.position = Vector2(120 + i * 180, 250 + (i % 3) * 14)
		sil.size = Vector2(64, 86)
		far.add_child(sil)


func _ground() -> void:
	var ground := Node2D.new()
	ground.z_index = -20
	add_child(ground)
	Draw.box(ground, WORLD.position, WORLD.size, Color(0.2, 0.32, 0.2), -20, Draw.grass())
	for i in 40:
		Draw.blob(ground, Vector2(randf_range(80, 3120), randf_range(80, 2120)), randf_range(50, 130), randf_range(28, 64), Color(0.16, 0.28, 0.16, 0.55), -19)
	for p in [Vector2(1560, 1680), Vector2(1480, 1540), Vector2(1640, 1500), Vector2(1400, 1380), Vector2(1720, 1420)]:
		DecorScript.puddle(ground, p, randf_range(28, 48))


func _paths() -> void:
	var ground := Node2D.new()
	ground.z_index = -12
	add_child(ground)
	var mud := Color(0.36, 0.24, 0.14)
	_road(ground, Vector2(1480, 1680), Vector2(1680, 1320), 78, mud)
	_road(ground, Vector2(1580, 1500), Vector2(760, 940), 62, mud)
	_road(ground, Vector2(1640, 1280), Vector2(1880, 1120), 56, mud)
	_road(ground, Vector2(1880, 1100), Vector2(2280, 760), 52, mud)
	DecorScript.footprints(ground, [
		Vector2(1588, 1760), Vector2(1570, 1680), Vector2(1540, 1580),
		Vector2(1480, 1480), Vector2(1360, 1320), Vector2(1100, 1140),
		Vector2(900, 1000), Vector2(760, 930),
	])


func _road(parent: Node2D, a: Vector2, b: Vector2, width: float, color: Color) -> void:
	var dir := b - a
	var steps := int(dir.length() / 34.0) + 1
	for i in steps:
		var p := a.lerp(b, float(i) / float(steps))
		Draw.blob(parent, p, width * 0.55, width * 0.28, color, -11)
		if i % 3 == 0:
			Draw.blob(parent, p + Vector2(0, 6), width * 0.28, 8, Color(0.45, 0.48, 0.42, 0.16), -10)


func _creek() -> void:
	var water := Node2D.new()
	water.z_index = -14
	add_child(water)
	var pts := [
		Vector2(1760, 80), Vector2(1860, 360), Vector2(1960, 640),
		Vector2(1880, 980), Vector2(1980, 1320), Vector2(2100, 1760),
	]
	for i in pts.size() - 1:
		var a: Vector2 = pts[i]
		var b: Vector2 = pts[i + 1]
		for s in 10:
			var p := a.lerp(b, float(s) / 10.0)
			var spr := Draw.box(water, p - Vector2(48, 28), Vector2(96, 56), Color(0.18, 0.4, 0.48, 0.92), -14, Draw.water())
			spr.material = Draw.water_shader()
		if i != 3:
			var midp: Vector2 = a.lerp(b, 0.5)
			Draw.blocker(water, Rect2(midp.x - 30, midp.y - 52, 60, 104))
	var ripples := GPUParticles2D.new()
	ripples.position = Vector2(1960, 700)
	ripples.amount = GameState.particle_amount(24)
	ripples.lifetime = 1.4
	var mat := ParticleProcessMaterial.new()
	mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	mat.emission_box_extents = Vector3(40, 220, 1)
	mat.direction = Vector3(0, 0.2, 0)
	mat.initial_velocity_min = 2
	mat.initial_velocity_max = 8
	mat.scale_min = 0.4
	mat.scale_max = 1.2
	mat.color = Color(0.7, 0.85, 0.9, 0.35)
	ripples.process_material = mat
	water.add_child(ripples)


func _village() -> void:
	_house({
		"pos": Vector2(1420, 1240), "wall": Color(0.52, 0.32, 0.2),
		"roof": Color(0.38, 0.18, 0.14), "door_id": "shop_door", "verb": "Knock",
	})
	_house({
		"pos": Vector2(1720, 1220), "wall": Color(0.44, 0.3, 0.22),
		"roof": Color(0.3, 0.18, 0.14), "door_id": "home_door", "verb": "Knock",
	})
	_house({
		"pos": Vector2(1860, 1400), "wall": Color(0.4, 0.26, 0.18),
		"roof": Color(0.26, 0.14, 0.12),
	})
	_house({
		"pos": Vector2(700, 820), "abandoned": true, "lit": false, "ajar": true,
		"size": Vector2(250, 168), "wall": Color(0.28, 0.2, 0.16),
		"roof": Color(0.16, 0.12, 0.1), "door_id": "enter_cabin", "verb": "Enter",
	})
	var bridge = BridgeScript.new()
	bridge.configure(BRIDGE)
	mid.add_child(bridge)
	var well = WellScript.new()
	well.configure(Vector2(1680, 1520))
	well.used.connect(func(id: String) -> void: used.emit(id))
	mid.add_child(well)
	DecorScript.lamp(mid, Vector2(1520, 1360))
	DecorScript.lamp(mid, Vector2(1700, 1340))
	DecorScript.lamp(mid, Vector2(1380, 1480))
	DecorScript.lamp(mid, Vector2(980, 1080))
	DecorScript.barrel(mid, Vector2(1500, 1300))
	DecorScript.crate(mid, Vector2(1760, 1300))
	DecorScript.fence_run(mid, Vector2(1280, 1280), 5)
	DecorScript.fence_run(mid, Vector2(560, 860), 4)
	DecorScript.signpost(mid, Vector2(1320, 1460), "village_sign", func(id: String) -> void: used.emit(id))


func _house(opts: Dictionary) -> void:
	var h = HouseScript.new()
	h.configure(opts)
	h.used.connect(func(id: String) -> void: used.emit(id))
	mid.add_child(h)


func _nature() -> void:
	var spots := [
		Vector2(1180, 1560), Vector2(1280, 1760), Vector2(1780, 1780),
		Vector2(1980, 1600), Vector2(2100, 1320), Vector2(480, 1100),
		Vector2(420, 740), Vector2(560, 620), Vector2(980, 640),
		Vector2(2140, 920), Vector2(2460, 820), Vector2(2580, 520),
		Vector2(2160, 680), Vector2(2340, 620), Vector2(2420, 700),
		Vector2(320, 1480), Vector2(2680, 1600), Vector2(200, 980),
		Vector2(3000, 900), Vector2(2800, 400),
	]
	for p in spots:
		var t = TreeScript.new()
		t.configure(p, randf_range(42, 58))
		mid.add_child(t)
	for p in [Vector2(2220, 710), Vector2(2310, 748), Vector2(2260, 790)]:
		var old = TreeScript.new()
		old.configure(p, 68.0)
		mid.add_child(old)
	var carved = TreeScript.new()
	carved.configure(Vector2(1960, 1180), 52.0, true, true)
	carved.used.connect(func(id: String) -> void: used.emit(id))
	mid.add_child(carved)
	for p in [Vector2(1540, 1600), Vector2(1360, 1500), Vector2(900, 1000), Vector2(1800, 1240)]:
		DecorScript.bush(mid, p)
	DecorScript.rock(mid, Vector2(2240, 780), 1.25)
	DecorScript.rock(mid, Vector2(2340, 800), 0.85)
	DecorScript.branches(mid, Vector2(820, 880))


func _clues() -> void:
	DecorScript.clue(mid, Vector2(1570, 1688), "footprints", "Inspect", func(id: String) -> void: used.emit(id), 70.0)
	DecorScript.dropped_lantern(mid, Vector2(1840, 1140), "lantern", func(id: String) -> void: used.emit(id))
	DecorScript.paper_scrap(mid, Vector2(1780, 980), "river_paper", func(id: String) -> void: used.emit(id))
	DecorScript.clue(mid, THREE_TREES, "three_trees", "Inspect", func(id: String) -> void: used.emit(id), 88.0)
	if GameState.site_ready():
		var glow := Draw.glow_light(mid, DARK_GROVE + Vector2(0, -20), Color(1.0, 0.82, 0.45), 0.55, 1.35)
		glow.name = "HuntGlow"
		var flies := GPUParticles2D.new()
		flies.position = THREE_TREES
		flies.amount = GameState.particle_amount(18)
		flies.lifetime = 2.2
		var mat := ParticleProcessMaterial.new()
		mat.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
		mat.emission_sphere_radius = 70.0
		mat.gravity = Vector3(0, -8, 0)
		mat.initial_velocity_min = 4
		mat.initial_velocity_max = 14
		mat.color = Color(0.95, 0.88, 0.45, 0.7)
		flies.process_material = mat
		mid.add_child(flies)


func _people() -> void:
	var shop = NpcScript.new()
	shop.configure(Vector2(1480, 1320), "shopkeeper", Color(0.32, 0.26, 0.46), Color(0.16, 0.1, 0.08))
	shop.talked.connect(func(id: String) -> void: used.emit(id))
	mid.add_child(shop)
	var child = NpcScript.new()
	child.configure(Vector2(1520, 1480), "child", Color(0.74, 0.38, 0.3), Color(0.12, 0.08, 0.06))
	child.talked.connect(func(id: String) -> void: used.emit(id))
	mid.add_child(child)
	var fish = NpcScript.new()
	fish.configure(Vector2(1780, 1160), "fisherman", Color(0.2, 0.36, 0.32), Color(0.2, 0.16, 0.1))
	fish.talked.connect(func(id: String) -> void: used.emit(id))
	mid.add_child(fish)


func _storm_lamps() -> void:
	for i in LAMP_SPOTS.size():
		var id := "storm_lamp_%d" % i
		DecorScript.storm_lantern(mid, LAMP_SPOTS[i], id, func(lid: String) -> void: used.emit(lid))


func refresh_lamp(id: String) -> void:
	var n: Node = mid.get_node_or_null(id)
	if n is Node2D:
		DecorScript.relight_storm_lantern(n as Node2D)


func _hunt() -> void:
	if GameState.lamps_done() or GameState.has_treasure("storm_chest"):
		reveal_chest()


func reveal_chest() -> void:
	if mid.get_node_or_null("VillageChest"):
		return
	var chest = ChestScript.new()
	chest.name = "VillageChest"
	chest.configure(SQUARE, "storm_chest")
	chest.used.connect(func(id: String) -> void: used.emit(id))
	mid.add_child(chest)


func _foreground() -> void:
	var fg := Node2D.new()
	fg.z_index = 40
	add_child(fg)
	for p in [Vector2(240, 1880), Vector2(720, 1960), Vector2(1400, 2040), Vector2(2200, 1900), Vector2(2900, 1800)]:
		DecorScript.grass(fg, p, Color(0.14, 0.3, 0.14, 0.9))
		DecorScript.bush(fg, p + Vector2(40, 10))
	Draw.poly(fg, PackedVector2Array([Vector2(80, 280), Vector2(420, 220), Vector2(400, 250), Vector2(100, 310)]), Color(0.14, 0.26, 0.14, 0.55), 41)
