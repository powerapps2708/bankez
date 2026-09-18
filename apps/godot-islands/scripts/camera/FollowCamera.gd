class_name FollowCamera
extends Camera2D

var target: Node2D
var indoor := false
var cinematic := false


func setup(follow: Node2D, world_rect: Rect2, zoom_amt: float = 1.28, inside: bool = false) -> void:
	target = follow
	indoor = inside
	cinematic = false
	zoom = Vector2(zoom_amt, zoom_amt)
	offset = Vector2.ZERO
	position_smoothing_enabled = false
	limit_smoothed = false
	limit_left = int(world_rect.position.x)
	limit_top = int(world_rect.position.y)
	limit_right = int(world_rect.end.x)
	limit_bottom = int(world_rect.end.y)
	make_current()
	if target:
		global_position = _wanted()


func shake(_amount: float = 10.0) -> void:
	pass


func pan_to(from: Vector2, to: Vector2, seconds: float) -> void:
	cinematic = true
	target = null
	global_position = from
	var tw := create_tween()
	tw.tween_property(self, "global_position", to, seconds).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	await tw.finished
	cinematic = false


func _wanted() -> Vector2:
	if target == null:
		return global_position
	return target.global_position + Vector2(0, -18.0 if indoor else -22.0)


func _physics_process(_delta: float) -> void:
	if cinematic or target == null:
		return
	global_position = _wanted()
