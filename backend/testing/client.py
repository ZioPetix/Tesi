
from requests import get, post, put, delete, session
from datetime import datetime

URL = "http://127.0.0.1:5050"


class ResponseFailed ( Exception ):
    def __init__( self, path, res, res_data, payload = ''  ):
        self.res = res
        self.res_data = res_data
        self.payload = payload
        self.path = path


def userBlueprint( email, password, name, surname ):
    return {
        "name": name,
        "email": email,
        "password": password,
        "surname": surname
    }

def projectBlueprint( name, desc, color, tasks=[], users=[] ):
    return {
        "name": name,
        "description": desc,
        "color": color,
        "tasks": tasks,
        "users": users,
    }

def taskBlueprint( name, desc, todos=[] ):
    return {
        "name": name,
        "description": desc,
        "todos": todos
    }

def todoBlueprint( name, desc, users=[], exp=None ):
    return {
        "name": name,
        "description": desc,
        "expiration_date": str(exp),
        "assigned_to": users,
    }




def findEntity( name, arr ):
    for p in arr :
        if p['name'] == name :
            return p
    return None


class Session:
    def __init__(self):
        self.s = session()
        self.active_time = 0

    
    def doRequest(self, method, path, d=None ):
        res = None
        res = method( URL + path, json=d )
        self.active_time += res.elapsed.total_seconds()

        if res.status_code != 200 :
            print( "[ STATUS ]", res.status_code )
            print( "[ MY DATA ]", d )
            print("[ PATH ]", path )
            exit()
            raise ResponseFailed(path, res, pay, d)

        pay = res.json()
        
        if pay['ok'] != True :
            raise ResponseFailed( path, res, pay, d )

        return pay['data']


    def login( self, user ):
        self.doRequest( self.s.post, "/user/login", user )

    def register( self, user ):
        self.doRequest(self.s.post, "/user/register", user)

    def logout( self ):
        self.doRequest( self.s.post, "/user/logout" )
    
    def deleteUser( self, user ):
        self.doRequest( self.s.delete, "/user/profile" )


    def createTodo( self, todo, proj_info, task_info ):
        data = self.doRequest( self.s.put, "/project-manager/" + str(proj_info['ID']) + "/task/" + str(task_info['ID']) + "/todo", todo )[0]
        return data

    def createTask( self, task, proj_info ):
        task_info = self.doRequest( self.s.put, "/project-manager/" + str(proj_info['ID']) + "/task/" ,{
            "name": task['name'],
            "description": task['description']
        } )[0]

        for todo in task['todos'] :
            self.createTodo( todo, proj_info, task_info )

        return task_info

    def createProject(self, blueprint ):
        proj_info = self.doRequest( self.s.post, "/project/create" , {
            "name": blueprint["name"],
            "description": blueprint["description"],
            "color": blueprint["color"],
            } )[0]
        
        if len( blueprint['users'] ) > 0 :
            self.updateProject( proj_info, { "add_user": blueprint['users'] } )

        for task in blueprint['tasks'] :
            self.createTask(task, proj_info)

        return proj_info


    def updateProject(self, proj_info, fields ):
        self.doRequest( self.s.post, "/project-manager/" + str( proj_info['ID'] ), fields )

    def updateTask(self, name, proj_info, fields ):
        taskid = findEntity( name, proj_info['tasks'] )['ID']
        self.doRequest( self.s.post, "/project-manager/" + str(  proj_info['ID']) + "/task/" + str(taskid), fields )

    def updateTodo(self, name, proj_info, task_info, fields ):
        todoid = findEntity( name, task_info['todos'] )['ID']
        self.doRequest( self.s.post, "/project-manager/" + str(  proj_info['ID']) + "/task/" + str(task_info['ID']) + "/todo/" + str(todoid) , fields )

    def deleteProject( self, proj_info ):
        self.doRequest( self.s.delete, "/project-manager/" + str( proj_info['ID'] ) )


    def deleteTask( self, proj_info, task_info ):
        taskid = task_info['ID']
        self.doRequest( self.s.delete, "/project-manager/" + str(  proj_info['ID']) + "/task/" + str(taskid) )


USERS = [
    userBlueprint("uno@uno.com","utenteuno",  "Utente1", "surUtente1" ), 
    userBlueprint("due@due.com", "utentedue", "Utente2", "surUtente2" ), 
    userBlueprint("tre@tre.com", "utentetre", "Utente3", "surUtente3" ),
    userBlueprint("quattro@quattro.com", "utentequattro", "Utente4", "surUtente4" ),
    userBlueprint("cinque@cinque.com", "utentecinque", "Utente5", "surUtente5" ),

    userBlueprint("sei@sei.com", "utentesei", "Utente6", "surUtente6" ),
    userBlueprint("sette@sette.com", "utentesette", "Utente7", "surUtente7" ),
    userBlueprint("otto@otto.com", "utenteotto", "Utente8", "surUtente8" ),
    userBlueprint("nove@nove.com", "utentenove", "Utente9", "surUtente9" ),
    userBlueprint("dieci@dieci.com", "utentedieci", "Utente10", "surUtente10" ),
    
]




from multiprocessing import Process, freeze_support
import time

PROJECTS = []

PROJ_NUM = 5
TASK_NUM = 50
TODO_NUM = 5
PROJ_USER_LIST = [ 
    USERS[-1]['email'], 
    USERS[-2]['email'], 
    USERS[-3]['email'], 
    USERS[-4]['email'], 
    USERS[-5]['email'] 
]

OVERVIEW_ATTEMPS = 5
LIST_ATTEMPS = 5




for proj_num in range( 5 ):
    task_list = []
    proj_name = "proj_"+str(proj_num)

    for task_num in range( TASK_NUM ):
        todo_list = []
        task_name = proj_name + "_task_"+str(task_num)

        for todo_num in range( TODO_NUM ) :
            todo_name = task_name + "_todo_"+str(todo_num)
            todo_users = PROJ_USER_LIST

            todo_list.append( todoBlueprint(
                todo_name,
                todo_name,
                todo_users
            ) )
        
        task_list.append( taskBlueprint(
            task_name,
            task_name,
            todo_list
        ) )
    
    PROJECTS.append( projectBlueprint(
        proj_name,
        proj_name,
        "--g-pink",
        tasks = task_list,
        users = PROJ_USER_LIST
    ) )


def thread(i):
    sess = Session()
    user = USERS[i]

    try:
        sess.register( user )
    except ResponseFailed as ex:
        pass
    
    sess.login( user )

    sess.active_time = 0
    proj_info = sess.createProject( PROJECTS[i] )
    time_create = sess.active_time

    sess.login( USERS[-1] )
    time_overview = 0
    for _ in range(OVERVIEW_ATTEMPS):
        sess.active_time = 0
        proj_info = sess.doRequest( sess.s.get, "/project-manager/"+str(proj_info['ID']) )[0]
        time_overview += sess.active_time / OVERVIEW_ATTEMPS 


    time_list = 0
    for _ in range(LIST_ATTEMPS):
        sess.active_time = 0
        res = sess.doRequest( sess.s.get, "/project/list" )
        time_list += sess.active_time / LIST_ATTEMPS
    sess.login( user )

    sess.active_time = 0
    #sess.deleteProject(proj_info)
    #if i == 0:
    #   for u in USERS:
    #        sess.login(u)
    #        sess.deleteUser(u)
    #sess.deleteTask( proj_info, proj_info['tasks'][0] )

    time_delete = sess.active_time

    sess.logout()

    print( user['email'], "\t" ,
            "create=%.3f" % time_create, 
            "\toverview=%.5f" % time_overview, 
            "\tdelete=", time_delete,
            "\tlist=%.5f" % time_list )



if __name__ == '__main__':
    freeze_support()

    s = Session()

    for user in USERS :
        try:
            s.register( user )
        except ResponseFailed as ex:
            pass


    th_list = []

    for i in range(PROJ_NUM):
        th = Process( target=thread, args=(i,) )
        th_list.append( th )

    for th in th_list:
        th.start()

    for th in th_list:
        th.join()