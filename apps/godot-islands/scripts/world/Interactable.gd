class_name Interactable
extends Area2D

signal activated(id: String)

@export var id: String = ""
@export var verb: String = "Inspect"
@export var radius: float = 56.0

var _player_inside := false
var _mark: Polygon2D
var _phase := 0.0


func setup(what: String, action: String = "Inspect", reach: float = 56.0) -> void:
	id = what
	verb = action
	radius = reach


func _ready() -> void:
	if get_child_count() == 0:
		var shape := CollisionShape2D.new()
		var circle := CircleShape2D.new()
		circle.radius = radius
		shape.shape = circle
		add_child(shape)
	_mark = Polygon2D.new()
	_mark.polygon = PackedVector2Array([
		Vector2(0, -10), Vector2(7, -4), Vector2(0, 4), Vector2(-7, -4),
	])
	_mark.color = Color(1.0, 0.92, 0.62, 0.0)
	_mark.position = Vector2(0, -58)
	_mark.visible = false
	add_child(_mark)
	var ring := Sprite2D.new()
	ring.name = "Ring"
	ring.texture = Gfx.shared_glow()
	ring.modulate = Color(1.0, 0.88, 0.5, 0.55)
	ring.scale = Vector2(0.28, 0.18)
	ring.position = Vector2(0, -52)
	ring.visible = false
	add_child(ring)
	body_entered.connect(_on_enter)
	body_exited.connect(_on_exit)
	monitoring = true
	monitorable = false
	collision_layer = 0
	collision_mask = 1
	call_deferred("_scan_overlap")


func _scan_overlap() -> void:
	if not is_inside_tree():
		return
	for body in get_overlapping_bodies():
		_on_enter(body)


func _process(delta: float) -> void:
	var ring: Sprite2D = get_node_or_null("Ring")
	if ring == null or not ring.visible:
		return
	_phase += delta * 4.0
	ring.position.y = -52.0 + sin(_phase) * 4.0
	ring.modulate.a = 0.4 + 0.2 * sin(_phase * 1.4)


func _is_player(body: Node) -> bool:
	return body is CharacterBody2D and body.has_method("set_joystick")


func _on_enter(body: Node) -> void:
	if _is_player(body):
		_player_inside = true
		if _mark:
			_mark.visible = false
		var ring: Sprite2D = get_node_or_null("Ring")
		if ring:
			ring.visible = true
		GameState.set_nearby(self)


func _on_exit(body: Node) -> void:
	if _is_player(body):
		_player_inside = false
		if _mark:
			_mark.visible = false
		var ring: Sprite2D = get_node_or_null("Ring")
		if ring:
			ring.visible = false
		if GameState.nearby == self:
			GameState.set_nearby(null)


func try_activate() -> void:
	activated.emit(id)
