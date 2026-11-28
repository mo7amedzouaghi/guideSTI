<?php
$cnx=mysqli_connect("localhost","root","","BD123");
$r="select bijou.idBij, description, avg(finition) from bijou, evaluation where bijou.idBij=evaluation.idBij and originalite='O' group by bijou.idBij, description";
$x=mysqli_query($cnx,$r);
echo "<table>";
while($l=mysqli_fetch_array($x)){ echo "<tr><td>".$l["idBij"]."</td><td>".$l["description"]."</td><td>".$l[2]."</td></tr>"; }
echo "</table>";
?>
