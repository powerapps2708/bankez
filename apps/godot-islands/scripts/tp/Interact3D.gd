class_name Interact3D
extends Area3D

signal activated(id: String)

var id: String = ""
var verb: String = "Inspect"


func setup(what: String, action: String = "Inspect", reach: float = 1.8) -> void:
	id = what
	verb = action
	var col := CollisionShape3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = reach
	col.shape = sphere
	add_child(col)
	monitoring = true
	monitorable = false
	collision_layer = 0
	collision_mask = 1
	body_entered.connect(_on_enter)
	body_exited.connect(_on_exit)
	call_deferred("_scan")


func _scan() -> void:
	if not is_inside_tree():
		return
	for body in get_overlapping_bodies():
		_on_enter(body)


func _on_enter(body: Node) -> void:
	if body is CharacterBody3D:
		GameState.set_nearby(self)


func _on_exit(body: Node) -> void:
	if body is CharacterBody3D and GameState.nearby == self:
		GameState.set_nearby(null)


func try_activate() -> void:
	activated.emit(id)
