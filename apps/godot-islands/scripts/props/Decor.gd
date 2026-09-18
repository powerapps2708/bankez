class_name IslandDecor
extends Node

const Draw := preload("res://scripts/core/Gfx.gd")
const InteractableScript := preload("res://scripts/world/Interactable.gd")


static func storm_lantern(parent: Node2D, pos: Vector2, id: String, on_used: Callable) -> Node2D:
	var n := Node2D.new()
	n.name = id
	n.position = pos
	Draw.box(n, Vector2(-5, -42), Vector2(10, 50), Color(0.22, 0.14, 0.08), 4, Draw.wood())
	var lit := SaveManager.has_discovered(id)
	var glass_c := Color(1.0, 0.78, 0.36) if lit else Color(0.22, 0.26, 0.3)
	Draw.blob(n, Vector2(0, -52), 12, 11, glass_c, 6)
	if lit:
		Draw.glow_light(n, Vector2(0, -52), Color(1.0, 0.72, 0.32), 0.95, 1.6)
	else:
		Draw.glow_light(n, Vector2(0, -52), Color(0.45, 0.55, 0.7), 0.25, 0.7)
	if not lit:
		var area = InteractableScript.new()
		area.setup(id, "Light", 62.0)
		area.activated.connect(on_used)
		n.add_child(area)
	parent.add_child(n)
	return n


static func relight_storm_lantern(n: Node2D) -> void:
	if n == null:
		return
	Draw.blob(n, Vector2(0, -52), 12, 11, Color(1.0, 0.78, 0.36), 6)
	Draw.glow_light(n, Vector2(0, -52), Color(1.0, 0.72, 0.32), 0.95, 1.6)
	for c in n.get_children():
		if c is Area2D:
			if GameState.nearby == c:
				GameState.set_nearby(null)
			c.queue_free()


static func canyon_vent(parent: Node2D, pos: Vector2, id: String, on_used: Callable) -> Node2D:
	var n := Node2D.new()
	n.name = id
	n.position = pos
	Draw.oval(n, Vector2(0, 10), 22, 10, Color(0.08, 0.04, 0.02, 0.45), 1)
	Draw.blob(n, Vector2(0, 2), 18, 10, Color(0.22, 0.12, 0.08), 2)
	var hot := not SaveManager.has_discovered(id)
	var glow_c := Color(1.0, 0.42, 0.1) if hot else Color(0.28, 0.22, 0.2)
	Draw.blob(n, Vector2(0, -6), 10, 8, glow_c, 4)
	if hot:
		Draw.glow_light(n, Vector2(0, -8), Color(1.0, 0.4, 0.08), 0.8, 1.2)
		var area = InteractableScript.new()
		area.setup(id, "Douse", 62.0)
		area.activated.connect(on_used)
		n.add_child(area)
	parent.add_child(n)
	return n


static func douse_canyon_vent(n: Node2D) -> void:
	if n == null:
		return
	Draw.blob(n, Vector2(0, -6), 10, 8, Color(0.28, 0.22, 0.2), 4)
	for c in n.get_children():
		if c is Area2D:
			if GameState.nearby == c:
				GameState.set_nearby(null)
			c.queue_free()
		if c is PointLight2D:
			c.queue_free()


static func lamp(parent: Node2D, pos: Vector2) -> Node2D:
	var n := Node2D.new()
	n.position = pos
	Draw.box(n, Vector2(-4, -40), Vector2(8, 48), Color(0.2, 0.13, 0.08), 4, Draw.wood())
	Draw.oval(n, Vector2(0, -48), 10, 9, Color(1.0, 0.74, 0.32), 6)
	Draw.glow_light(n, Vector2(0, -48), Color(1.0, 0.68, 0.3), 0.85, 1.5)
	parent.add_child(n)
	return n


static func barrel(parent: Node2D, pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	Draw.oval(n, Vector2(0, 8), 14, 6, Color(0.04, 0.03, 0.02, 0.35), 1)
	Draw.box(n, Vector2(-12, -18), Vector2(24, 28), Color(0.36, 0.2, 0.1), 2, Draw.wood())
	Draw.box(n, Vector2(-12, -10), Vector2(24, 4), Color(0.22, 0.12, 0.07), 3)
	parent.add_child(n)


static func crate(parent: Node2D, pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	Draw.box(n, Vector2(-14, -16), Vector2(28, 24), Color(0.4, 0.26, 0.12), 2, Draw.wood())
	Draw.box(n, Vector2(-14, -6), Vector2(28, 3), Color(0.22, 0.14, 0.08), 3)
	parent.add_child(n)


static func fence_run(parent: Node2D, start: Vector2, count: int, gap: float = 28.0) -> void:
	for i in count:
		var n := Node2D.new()
		n.position = start + Vector2(i * gap, 0)
		Draw.box(n, Vector2(-3, -22), Vector2(6, 28), Color(0.26, 0.16, 0.08), 2, Draw.wood())
		if i < count - 1:
			Draw.box(n, Vector2(3, -16), Vector2(gap - 4, 4), Color(0.3, 0.18, 0.1), 3, Draw.wood())
		parent.add_child(n)


static func rock(parent: Node2D, pos: Vector2, scale_amt: float = 1.0) -> Node2D:
	var n := Node2D.new()
	n.position = pos
	Draw.oval(n, Vector2(0, 0), 18 * scale_amt, 11 * scale_amt, Color(0.28, 0.28, 0.3), 2)
	Draw.oval(n, Vector2(-6, -4), 10 * scale_amt, 7 * scale_amt, Color(0.36, 0.36, 0.38), 3)
	parent.add_child(n)
	return n


static func bush(parent: Node2D, pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	Draw.oval(n, Vector2(0, 0), 20, 12, Color(0.1, 0.22, 0.12), 2)
	Draw.oval(n, Vector2(-10, -4), 12, 9, Color(0.14, 0.28, 0.14), 3)
	Draw.oval(n, Vector2(10, -3), 11, 8, Color(0.12, 0.26, 0.13), 3)
	parent.add_child(n)


static func grass(parent: Node2D, pos: Vector2, color: Color = Color(0.16, 0.32, 0.14)) -> void:
	var n := Node2D.new()
	n.position = pos
	for i in 4:
		var x := -8 + i * 5
		Draw.poly(n, PackedVector2Array([Vector2(x, 6), Vector2(x + 3, 6), Vector2(x + 1 + randf_range(-2, 2), -10)]), color, 20)
	parent.add_child(n)


static func puddle(parent: Node2D, pos: Vector2, rx: float = 34.0) -> Node2D:
	var n := Node2D.new()
	n.position = pos
	n.set_meta("puddle", true)
	Draw.oval(n, Vector2(0, 0), rx, rx * 0.42, Color(0.12, 0.2, 0.28, 0.62), 1)
	Draw.oval(n, Vector2(-6, -2), rx * 0.4, rx * 0.12, Color(0.55, 0.68, 0.78, 0.22), 2)
	parent.add_child(n)
	return n


static func footprints(parent: Node2D, points: Array) -> void:
	for i in points.size():
		var p: Vector2 = points[i]
		var fade := 0.92 - i * 0.04
		var dir := Vector2.UP
		if i < points.size() - 1:
			dir = (points[i + 1] as Vector2) - p
		var ang := dir.angle()
		var off := Vector2(cos(ang + PI * 0.5), sin(ang + PI * 0.5)) * 7.0
		Draw.oval(parent, p + off, 10, 6, Color(0.08, 0.04, 0.02, fade), 2)
		Draw.oval(parent, p - off + Vector2(0, 8), 8.5, 5.2, Color(0.08, 0.04, 0.02, fade * 0.88), 2)
		Draw.oval(parent, p + off + Vector2(-2, -1), 4, 2, Color(0.32, 0.38, 0.4, fade * 0.18), 3)


static func dropped_lantern(parent: Node2D, pos: Vector2, id: String, on_used: Callable) -> void:
	var n := Node2D.new()
	n.position = pos
	n.rotation = 0.7
	Draw.box(n, Vector2(-5, -8), Vector2(10, 18), Color(0.22, 0.14, 0.08), 5, Draw.wood())
	Draw.oval(n, Vector2(0, -12), 7, 6, Color(0.7, 0.45, 0.18, 0.55), 6)
	Draw.glow_light(n, Vector2(0, -10), Color(1.0, 0.55, 0.2), 0.35, 0.8)
	var area = InteractableScript.new()
	area.setup(id, "Inspect", 48.0)
	area.activated.connect(on_used)
	n.add_child(area)
	parent.add_child(n)


static func branches(parent: Node2D, pos: Vector2) -> void:
	var n := Node2D.new()
	n.position = pos
	Draw.poly(n, PackedVector2Array([Vector2(-20, 4), Vector2(28, -6), Vector2(26, -2), Vector2(-18, 8)]), Color(0.22, 0.14, 0.08), 3)
	Draw.poly(n, PackedVector2Array([Vector2(-4, 2), Vector2(16, 14), Vector2(14, 16)]), Color(0.18, 0.12, 0.07), 3)
	parent.add_child(n)


static func signpost(parent: Node2D, pos: Vector2, id: String, on_used: Callable) -> void:
	var n := Node2D.new()
	n.position = pos
	Draw.box(n, Vector2(-4, -28), Vector2(8, 36), Color(0.26, 0.16, 0.08), 3, Draw.wood())
	Draw.box(n, Vector2(-22, -40), Vector2(48, 18), Color(0.34, 0.22, 0.12), 4, Draw.wood())
	var area = InteractableScript.new()
	area.setup(id, "Inspect", 46.0)
	area.activated.connect(on_used)
	n.add_child(area)
	parent.add_child(n)


static func glow_coin(parent: Node2D, pos: Vector2, id: String, on_used: Callable) -> Node2D:
	if SaveManager.has_discovered(id):
		return null
	var n := Node2D.new()
	n.name = id
	n.position = pos
	Draw.oval(n, Vector2(0, 8), 12, 5, Color(0.04, 0.03, 0.02, 0.4), 1)
	Draw.oval(n, Vector2(0, -6), 11, 11, Color(0.95, 0.78, 0.28), 4)
	Draw.oval(n, Vector2(-3, -9), 4, 3, Color(1.0, 0.92, 0.55, 0.8), 5)
	Draw.glow_light(n, Vector2(0, -8), Color(1.0, 0.82, 0.35), 0.7, 1.15)
	var area = InteractableScript.new()
	area.setup(id, "Take", 52.0)
	area.activated.connect(on_used)
	n.add_child(area)
	parent.add_child(n)
	return n


static func paper_scrap(parent: Node2D, pos: Vector2, id: String, on_used: Callable) -> void:
	var n := Node2D.new()
	n.position = pos
	n.rotation = -0.2
	Draw.box(n, Vector2(-12, -8), Vector2(24, 16), Color(0.78, 0.66, 0.42), 4, Draw.paper())
	Draw.box(n, Vector2(-8, -4), Vector2(18, 12), Color(0.7, 0.58, 0.36), 5, Draw.paper())
	var area = InteractableScript.new()
	area.setup(id, "Inspect", 46.0)
	area.activated.connect(on_used)
	n.add_child(area)
	parent.add_child(n)


static func clue(parent: Node2D, pos: Vector2, id: String, verb: String, on_used: Callable, reach: float = 52.0) -> Node2D:
	var n := Node2D.new()
	n.position = pos
	var area = InteractableScript.new()
	area.setup(id, verb, reach)
	area.activated.connect(on_used)
	n.add_child(area)
	parent.add_child(n)
	return n
