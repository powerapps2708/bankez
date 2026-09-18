class_name BurningCanyon
extends Node2D

const Draw := preload("res://scripts/core/Gfx.gd")
const HouseScript := preload("res://scripts/props/House.gd")
const TreeScript := preload("res://scripts/props/Tree.gd")
const ChestScript := preload("res://scripts/props/Chest.gd")
const DecorScript := preload("res://scripts/props/Decor.gd")

const WORLD := Rect2(0, 0, 2400, 1700)
const SPAWN := Vector2(1200, 1320)
const FORGE := Vector2(1200, 980)
const VENT_SPOTS := [
	Vector2(1080, 1260),
	Vector2(1320, 1240),
	Vector2(1090, 1420),
	Vector2(1310, 1440),
	Vector2(1200, 1160),
]

signal used(id: String)

var mid: Node2D


func build() -> void:
	seed(22)
	_sky()
	_ground()
	_lava()
	mid = Node2D.new()
	mid.name = "Mid"
	mid.y_sort_enabled = true
	add_child(mid)
	_camp()
	_rocks()
	_vents()
	if GameState.vents_done() or GameState.has_treasure("canyon_chest"):
		reveal_chest()


func _sky() -> void:
	var sky := Sprite2D.new()
	sky.centered = false
	sky.texture = Draw.canyon_sky()
	sky.position = Vector2(0, -80)
	sky.scale = Vector2(WORLD.size.x / 8.0, 480.0 / 128.0)
	sky.z_index = -40
	add_child(sky)


func _ground() -> void:
	var ground := Node2D.new()
	ground.z_index = -20
	add_child(ground)
	Draw.box(ground, WORLD.position, WORLD.size, Color(0.38, 0.18, 0.1), -20, Draw.mud())
	for i in 24:
		Draw.blob(ground, Vector2(randf_range(80, 2320), randf_range(80, 1620)), randf_range(40, 110), randf_range(22, 50), Color(0.32, 0.12, 0.08, 0.5), -19)


func _lava() -> void:
	var water := Node2D.new()
	water.z_index = -14
	add_child(water)
	var pts := [
		Vector2(1680, 80), Vector2(1740, 420), Vector2(1660, 780),
		Vector2(1760, 1120), Vector2(1840, 1500),
	]
	for i in pts.size() - 1:
		var a: Vector2 = pts[i]
		var b: Vector2 = pts[i + 1]
		for s in 8:
			var p := a.lerp(b, float(s) / 8.0)
			Draw.box(water, p - Vector2(40, 24), Vector2(80, 48), Color(0.92, 0.32, 0.08, 0.92), -14, Draw.lava())
		if i != 2:
			var midp: Vector2 = a.lerp(b, 0.5)
			Draw.blocker(water, Rect2(midp.x - 26, midp.y - 46, 52, 92))


func _camp() -> void:
	_house({
		"pos": Vector2(1040, 920), "wall": Color(0.42, 0.18, 0.12),
		"roof": Color(0.28, 0.08, 0.08), "door_id": "canyon_hut", "verb": "Knock",
	})
	_house({
		"pos": Vector2(1360, 900), "wall": Color(0.36, 0.16, 0.1),
		"roof": Color(0.22, 0.08, 0.06),
	})
	DecorScript.barrel(mid, Vector2(1120, 1000))
	DecorScript.crate(mid, Vector2(1280, 1020))
	DecorScript.signpost(mid, Vector2(980, 1100), "canyon_sign", func(id: String) -> void: used.emit(id))


func _house(opts: Dictionary) -> void:
	var h = HouseScript.new()
	h.configure(opts)
	h.used.connect(func(id: String) -> void: used.emit(id))
	mid.add_child(h)


func _rocks() -> void:
	for p in [Vector2(860, 1180), Vector2(1540, 1200), Vector2(900, 1480), Vector2(1500, 1460), Vector2(720, 980), Vector2(1680, 860)]:
		DecorScript.rock(mid, p, randf_range(0.9, 1.4))
	for p in [Vector2(640, 1280), Vector2(1760, 1100), Vector2(480, 860), Vector2(2000, 700)]:
		var t = TreeScript.new()
		t.configure(p, randf_range(34, 46))
		mid.add_child(t)


func _vents() -> void:
	for i in VENT_SPOTS.size():
		var id := "canyon_vent_%d" % i
		DecorScript.canyon_vent(mid, VENT_SPOTS[i], id, func(lid: String) -> void: used.emit(lid))


func refresh_vent(id: String) -> void:
	var n: Node = mid.get_node_or_null(id)
	if n is Node2D:
		DecorScript.douse_canyon_vent(n as Node2D)


func reveal_chest() -> void:
	if mid.get_node_or_null("CanyonChest"):
		return
	var chest = ChestScript.new()
	chest.name = "CanyonChest"
	chest.configure(FORGE, "canyon_chest")
	chest.used.connect(func(id: String) -> void: used.emit(id))
	mid.add_child(chest)
